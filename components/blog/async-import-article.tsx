import { InternalLink } from "@/components/internal-link";

const jobExample = `type RowCounts = {
  processed: number;
  accepted: number;
  rejected: number;
};

type ImportJob =
  | { id: string; status: "queued" | "processing" }
  | {
      id: string;
      status: "completed" | "partiallyFailed";
      counts: RowCounts;
    }
  | { id: string; status: "failed"; reason: string; counts?: RowCounts };

function statusView(
  importId: string,
  lastKnown: ImportJob | undefined,
  refreshFailed: boolean,
) {
  const job = lastKnown?.id === importId ? lastKnown : undefined;

  return {
    status: job?.status ?? "unknown",
    stale: refreshFailed && Boolean(job),
    canRetryStatus: refreshFailed,
    keepPolling:
      !refreshFailed &&
      (!job || job.status === "queued" || job.status === "processing"),
  };
}`;

export function AsyncImportArticle() {
  return (
    <article className="article-body article-body--focused">
      <p className="article-lead">
        A user uploads a CSV, maps its columns and clicks Execute. The API
        accepts the request. A few seconds later, some rows have been written
        and others have failed. When should the interface report success?
      </p>
      <p>
        I had to make that distinction while designing the frontend workflow
        for a custom metrics import in an enterprise analytics application.
        The file itself was not the difficult part. It was keeping validation
        correct while the user could still make changes, then following a
        background job whose lifetime was independent of the React screen.
      </p>

      <h2 id="validation">Validation belongs to the draft</h2>
      <p>
        In this workflow, users could preview a small sample of records and
        map CSV columns to the fields required by the destination metric.
        Header validation and mapping validation answered different questions:
        could we read the file, and did it contain the data we needed?
      </p>
      <p>
        Take a simplified example with two required target fields,{" "}
        <code>recordedAt</code> and <code>metricValue</code>. Both are mapped,
        so execution is available. The user goes back, removes the date
        mapping and returns to the preview. The earlier validation result is
        now irrelevant, even though the file has not changed.
      </p>
      <p>
        I treated required mapping coverage as a condition for execution,
        not a one-time check on entering a step. I would derive that
        condition from the current draft rather than store a separate{" "}
        <code>isValid</code> flag. Otherwise every edit, reset and backward
        navigation becomes another place to invalidate the same flag.
      </p>
      <figure className="article-range-flow">
        <figcaption>Two ownership boundaries and a result</figcaption>
        <div className="article-range-flow__steps">
          <div>
            <span>Before submission</span>
            <strong>Editable draft</strong>
            <small>File, preview, mappings, validation</small>
          </div>
          <div>
            <span>After acceptance</span>
            <strong>Import job</strong>
            <small>Server-owned ID and processing status</small>
          </div>
          <div>
            <span>After processing</span>
            <strong>Import result</strong>
            <small>Accepted rows, rejected rows, recovery</small>
          </div>
        </div>
      </figure>

      <h2 id="lifecycle">The request and the job have different lifetimes</h2>
      <p>
        Once the backend accepted the import, the interface stopped treating
        the draft as the source of truth. The job ID connected queue processing,
        results and subsequent visits. The number of rows written could only
        come from the result, not from a successful POST response.
      </p>
      <p>
        I separated request cleanup from execution. If a user left the page
        while processing was in progress, polling could stop without
        cancelling the import. Returning through the import list restored the
        status and results using the import identity. That avoided making
        an open browser tab a requirement for completing the work.
      </p>
      <p>
        There is another distinction worth representing in code: a failed
        status request does not mean the job failed. This reduced TypeScript
        example models the two independently. The names and polling policy
        are illustrative, not the production API or source code.
      </p>
      <div className="article-code">
        <div className="article-code__header">
          <span>TypeScript · illustrative example</span>
          <span>Not production code</span>
        </div>
        <pre><code>{jobExample}</code></pre>
      </div>
      <p>
        Final counts are not available on an active job. If a poll times
        out while a known job is processing, the view retains its last known
        status and marks it stale. If there is no matching snapshot, the
        status is unknown. The example pauses polling after a failed refresh
        and exposes a status retry; bounded automatic retries with backoff
        would also be reasonable, depending on the API and expected job
        duration.
      </p>
      <p>
        In React, I would scope the status query to the current import ID,
        prevent overlapping polls and clean up when the identity changes.
        Checking the ID protects against displaying a result for a different
        import, but it does not resolve out-of-order updates for the same
        import. Serial polling is one option; if concurrent requests are
        necessary, the service needs a reliable ordering contract.
      </p>
      <p>
        Submission has a different recovery problem. If the POST times
        out, the server might have accepted the job before the connection
        was lost. Without an agreed idempotency or lookup mechanism, I
        would not automatically submit the file again. Retrying a status
        request and retrying execution are not interchangeable operations.
      </p>

      <h2 id="partial-failure">Partial failure changes the recovery model</h2>
      <p>
        In this illustrative result, the worker has processed 120 rows,
        accepted 117 and rejected three. A binary success message would hide
        three problems; a failure message would hide 117 successful writes.
      </p>
      <div className="article-result" role="group" aria-label="Illustrative import result, not production data">
        <div>
          <span className="article-result__eyebrow">Total</span>
          <strong>120</strong>
          <small>Rows processed</small>
        </div>
        <div>
          <span className="article-result__eyebrow">Rejected</span>
          <strong>3</strong>
          <small>Rows requiring correction</small>
        </div>
        <div>
          <span className="article-result__eyebrow">Accepted</span>
          <strong>117</strong>
          <small>Rows saved successfully</small>
        </div>
      </div>
      <p>
        The workflow I delivered displayed the processed, successful and
        failed counts separately, with a downloadable row-level error
        report. Accepted data remained usable in KPI reporting. The report
        gave users something specific to correct instead of asking them
        to start the entire import again.
      </p>
      <p>
        There was a trade-off here. All-or-nothing processing would simplify
        the result and potentially make retries easier to reason about.
        Preserving valid records made the workflow more useful, but required
        a distinct partial result and a clearer recovery contract. Before
        adding a retry action, I would establish whether it submits only
        corrected rows or relies on server-side deduplication. With neither
        guarantee, repeating the original upload might duplicate accepted data.
      </p>
      <p>
        I would also agree on what the counts mean. In the example above,
        accepted plus rejected equals processed. That does not necessarily
        mean processed equals submitted if a job terminates early. A UI
        should not infer that unprocessed records were rejected.
      </p>

      <h2 id="verification">What I would verify at the boundaries</h2>
      <p>
        The important checks in the project covered validation gates,
        lifecycle transitions, refresh recovery and error reporting. For
        the simplified model above, these are the scenarios I would carry
        into automated tests:
      </p>
      <ul className="article-checks list-disc">
        <li>Remove a required mapping after preview: execution is blocked.</li>
        <li>Accept a submission but leave the job queued: no success message.</li>
        <li>Fail a poll during processing: keep the prior status, not a failed job.</li>
        <li>Switch import IDs: never display the previous job&apos;s result.</li>
        <li>Return a partial result: verify both counts and the error report action.</li>
        <li>Refresh while processing: restore the same import without resubmitting.</li>
      </ul>
      <p>
        The main thing I took from this work is that the browser&apos;s state is
        only one part of an asynchronous workflow. When the frontend owns
        input validation and the backend owns execution, the handoff needs
        to be explicit. That is what makes recovery and error handling
        straightforward to reason about, rather than a collection of special
        cases in the component.
      </p>
      <p>
        The <InternalLink href="/work/custom-metrics-import">Custom Metrics Import case study</InternalLink>{" "}
        covers the broader workflow, from file preparation to KPI reporting.
      </p>
    </article>
  );
}
