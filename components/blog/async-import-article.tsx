import { InternalLink } from "@/components/internal-link";

const jobExample = `type RowCounts = {
  total: number;
  successful: number;
  failed: number;
};

type ImportJob =
  | { id: string; status: "queued" | "processing" }
  | {
      id: string;
      status: "completed" | "partiallyFailed";
      counts: RowCounts;
    }
  | { id: string; status: "failed"; reason: string; counts?: RowCounts };

function shouldPoll(job: ImportJob) {
  return job.status === "queued" || job.status === "processing";
}`;

export function AsyncImportArticle() {
  return (
    <article className="article-body article-body--focused">
      <p className="article-lead">
        A CSV can pass every check in the browser and still produce a partial
        failure after submission. If the interface treats a successful request
        as a successful import, users can leave with the wrong understanding
        of what happened to their data.
      </p>
      <p>
        I encountered this while working on a custom metrics import in an
        enterprise analytics application. The workflow included file validation,
        a preview, field mapping, execution, and an error report. The difficult
        part was keeping that workflow coherent once processing moved outside
        the browser request.
      </p>

      <h2 id="validation">Validation belongs to the draft</h2>
      <p>
        Previewing the CSV gave users a chance to inspect the structure and a
        few sample rows before mapping columns to the target fields. A file
        could have valid headers but still be missing a required mapping.
        Those are different problems, and they need different feedback.
      </p>
      <p>
        We kept the mapping editable until execution. If a user returned to
        the mapping step and removed a required field, the draft had to become
        invalid again. A previously successful validation was not enough.
        Deriving whether execution was available from the current mappings
        avoided maintaining a separate flag that could get out of sync.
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
        Once the backend accepted the import, the interface switched from
        editing a draft to following an import identity and its status.
        The POST response told us that a job existed, not that every row
        had been written successfully.
      </p>
      <p>
        This distinction mattered when a user refreshed the page or navigated
        elsewhere. Stopping a status request or cleaning up polling on unmount
        did not cancel the backend work. The user could return to the import
        list and inspect the job again instead of starting over.
      </p>
      <p>
        Here is a reduced TypeScript model of that boundary. The field names are
        illustrative, not an application contract.
      </p>
      <div className="article-code">
        <div className="article-code__header">
          <span>TypeScript · illustrative example</span>
          <span>Not production code</span>
        </div>
        <pre><code>{jobExample}</code></pre>
      </div>
      <p>
        The discriminated union keeps final row counts out of the non-terminal
        states, and allows for a job that fails before its row counts are known.
        It also gives polling a clear stopping condition. In an actual
        integration, I would validate the API payload at the boundary and scope
        polling to the current import ID, so a response for an earlier job
        cannot replace the job on screen.
      </p>
      <p>
        A failed status request is a separate condition. The last known job
        status might still be processing; a network error alone is not
        evidence that the import failed. Keep the last known status visible,
        show that it could not be refreshed, and let the user retry the status
        request rather than submit the file again.
      </p>

      <h2 id="partial-failure">Partial failure needs a useful result</h2>
      <p>
        Consider an illustrative import of 120 rows. The worker accepts 117 and
        rejects three. The final result should tell the user what was saved
        and what needs attention.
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
        In the workflow I worked on, we displayed the successful and failed
        totals separately and provided a downloadable row-level error
        report. A single success or failure message would have hidden
        information people needed to correct the rejected records.
      </p>
      <p>
        Preserving valid rows requires more care than an all-or-nothing
        import. Retrying the entire file can duplicate accepted records unless
        the service defines how repeat submissions are handled. Before
        offering a retry action, I would agree with the backend team on
        whether the retry contains only rejected rows or uses an explicit
        idempotency mechanism. I would not assume either behaviour from
        the status endpoint.
      </p>

      <h2 id="verification">The cases worth testing</h2>
      <p>
        I would focus the tests on the points where ownership changes. Change
        a required mapping after preview and verify that execution is blocked.
        Accept a job but keep it queued and verify that no success appears.
        Refresh during processing and confirm the job can be recovered by ID.
        Simulate a failed poll while processing and verify that the UI does
        not report a failed import. Finally, return a partial result and
        check that the accepted rows, rejected rows, and recovery action are
        represented correctly.
      </p>
      <p>
        These behaviours are more useful to verify than whether a spinner
        simply appears at the right step. The interface should tell users what
        the system actually knows, even when that knowledge is incomplete.
      </p>
      <p>
        The <InternalLink href="/work/custom-metrics-import">Custom Metrics Import case study</InternalLink>{" "}
        covers the broader workflow, from file preparation to KPI reporting.
      </p>
    </article>
  );
}
