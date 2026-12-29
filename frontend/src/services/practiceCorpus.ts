// Labeled coaching examples. Each criterion is one observable action in a scenario.
type Criterion = { action: string; examples: string[] };
export type Scenario = { skill: string; source?: string; question: string; criteria: Criterion[] };
const criterion = (action: string, ...examples: string[]): Criterion => ({ action, examples });

export const tracks: Record<string, Scenario[]> = {
  'Full Stack Developer': [
    { skill: 'Frontend diagnosis', question: 'A search page freezes while someone types. How would you find the slow part and check that your fix helped?', criteria: [
      criterion('Record a browser performance trace while reproducing the freeze.', 'Profile rendering in React DevTools', 'Record a browser performance trace', 'Measure expensive component renders with the profiler'),
      criterion('Compare input latency on the same workload before and after the change.', 'Compare input latency before and after', 'Measure keystroke delay on the same device', 'Benchmark interaction responsiveness on the original search workload')] },
    { skill: 'Form reliability', question: 'A checkout form says the order was saved even when the API fails. How would you change the UI and test it?', criteria: [
      criterion('Wait for the server response and show an error if saving fails.', 'Check response status before showing success', 'Display an error when the request fails', 'Wait for server confirmation before marking the order saved'),
      criterion('Exercise the failed request in a UI test.', 'Mock a failed API response in a component test', 'Simulate a server error and assert the error message', 'Test checkout with a rejected network request')] },
    { skill: 'Accessible interaction', question: 'A customer using only a keyboard cannot complete a modal form. How would you repair the interaction and verify it?', criteria: [
      criterion('Manage keyboard focus when the dialog opens and closes.', 'Move focus inside the dialog and return focus to the trigger', 'Trap tab focus within the open modal', 'Restore keyboard focus to the opener on close'),
      criterion('Complete the whole form using a keyboard.', 'Test the form with Tab Shift Tab Enter and Escape', 'Navigate and submit using only the keyboard', 'Verify tab order and keyboard dismissal manually')] }
  ],
  'Machine Learning Engineer': [
    { skill: 'Evaluation design', question: 'A churn model scores well offline. Several monthly rows belong to each customer. How would you evaluate its ability to predict future churn for new customers?', criteria: [
      criterion('Hold out customers so one person cannot appear in both sets.', 'Group the split by customer identifier', 'Keep customers disjoint across training and test sets', 'Hold out unseen users to prevent customer leakage'),
      criterion('Evaluate on a later period using only features available at prediction time.', 'Use a chronological split and test on future months', 'Exclude future information from training features', 'Backtest on later dates with point in time features')] },
    { skill: 'Imbalanced classification', question: 'Only one in a hundred transactions is fraudulent. What would you measure and how would you choose an alert threshold?', criteria: [
      criterion('Review precision and recall for the rare class.', 'Plot the precision recall curve', 'Measure how many frauds are caught and how many alerts are false', 'Track fraud recall and alert precision'),
      criterion('Select a threshold using validation costs or review capacity.', 'Tune the threshold on validation data using false positive costs', 'Choose a cutoff within the manual review budget', 'Weigh missed fraud losses against investigation cost')] },
    { skill: 'Production monitoring', question: 'A deployed forecast deteriorates after a product launch. How would you investigate and recover?', criteria: [
      criterion('Compare live input distributions with training data by cohort.', 'Check feature drift by comparing live and training distributions', 'Inspect input shifts across launch cohorts', 'Compare production feature histograms against the training baseline'),
      criterion('Evaluate a replacement against the baseline before rollout.', 'Backtest a retrained model against the baseline', 'Shadow test the challenger before deployment', 'Validate the replacement on recent labeled data before promotion')] }
  ],
  'Backend Software Engineer': [
    { skill: 'Retry-safe writes', question: 'A payment client retries after a timeout and some customers get charged twice. How would you make retries safe under concurrency?', criteria: [
      criterion('Reuse a stable idempotency key for every retry of one payment.', 'Reuse the same idempotency key for retries', 'Deduplicate using a stable payment request identifier', 'Return the stored result for the same operation key'),
      criterion('Enforce uniqueness atomically in durable storage.', 'Add a unique constraint on the payment key', 'Insert the request identifier in an atomic transaction', 'Use a database uniqueness constraint to handle concurrent requests')] },
    { skill: 'Database performance', question: 'An orders query slows down as the table grows. How would you diagnose it and verify an improvement?', criteria: [
      criterion('Inspect the actual query plan and identify expensive scans.', 'Use explain analyze to inspect the execution plan', 'Look for sequential scans and expensive joins', 'Compare estimated and actual rows in the query plan'),
      criterion('Benchmark the change under representative traffic.', 'Compare p95 latency under realistic load', 'Benchmark query time before and after with production sized data', 'Load test the index change with representative traffic')] },
    { skill: 'Cache consistency', question: 'Customers still see the old shipping address just after saving a new one. What would you change and how would you test it?', criteria: [
      criterion('Invalidate or update the correct cache entry after the write commits.', 'Invalidate the address cache after the database commit', 'Evict the customer cache key after saving', 'Refresh the cached address after a successful write'),
      criterion('Test a cached read followed by a write and another read.', 'Warm the cache then update the address and read again', 'Test read after write with an existing cached value', 'Assert the next fetch returns the new address in an integration test')] }
  ],
  'Data Engineer': [
    {skill:'Event ingestion', source:'https://landthelab.com/questions/design-data-pipelines-for-a-short-video-app',
     question:'Design analytics ingestion for a short-video app. How would you capture playback events and keep retries from inflating watch counts?', criteria:[
       criterion('Write playback events to a durable event stream.', 'Publish view records to a Kafka topic', 'Buffer player events in a persistent queue', 'Append watch events to a replayable log'),
       criterion('Deduplicate retries with a stable event identifier.', 'Assign a unique view event ID before retrying', 'Deduplicate by event key at ingestion', 'Upsert by playback identifier to avoid double counting')]},
    {skill:'Event-time ordering',source:'https://landthelab.com/questions/deduplicate-and-order-logs-from-batch-and-streaming-sources',
     question:'Batch files and a stream deliver overlapping logs at different times. How would you merge duplicates and handle late events?', criteria:[
       criterion('Merge records on a stable identity shared by both sources.', 'Deduplicate batch and stream rows by log identifier', 'Upsert using the original event key', 'Match duplicates on a common record ID'),
       criterion('Use event time with a lateness policy.', 'Process by event timestamp with a watermark', 'Reconcile late records after the event time window closes', 'Allow bounded lateness and correct older windows')]},
    {skill:'Telemetry replay',source:'https://landthelab.com/questions/design-a-device-telemetry-pipeline-for-real-time-and-batch-use',
     question:'Design a device telemetry pipeline for live dashboards and historical recomputation. What serves each workload?', criteria:[
       criterion('Serve fresh aggregates from a streaming processor.', 'Compute live metrics with windowed stream aggregation', 'Update the dashboard from a low latency streaming job', 'Maintain rolling device metrics as readings arrive'),
       criterion('Retain raw events in durable storage for batch replay.', 'Archive raw telemetry to object storage', 'Recompute past results by replaying an immutable event archive', 'Keep original readings in a data lake for historical backfills')]}
  ],
  'Algorithms Engineer': [
    {skill:'String rotation',source:'https://stackoverflow.com/q/2553522',
     question:'Explain a substring-based test for whether one string is a rotation of another. Which preliminary check is necessary?',criteria:[
       criterion('Reject inputs of unequal length.', 'Check both strings have the same length', 'Compare string sizes before searching', 'Different lengths cannot represent a rotation'),
       criterion('Search for the second string inside two copies of the first.', 'Check whether the doubled string contains the target', 'Concatenate the source with itself and search for a substring', 'Find the candidate in two consecutive copies of the original')]},
    {skill:'Linked-list merge',source:'https://stackoverflow.com/q/10707352',
     question:'Explain how to merge two sorted linked lists by relinking their nodes. How do you choose the next node and finish when one list runs out?',criteria:[
       criterion('Link the smaller current head and advance that input.', 'Compare both heads and splice the smaller node onto the tail', 'Pick the lesser head then advance its pointer', 'Reuse the smallest remaining node at each step'),
       criterion('Attach the remaining suffix when either input is exhausted.', 'Append the rest of the nonempty list', 'Point the tail at the leftover chain', 'Return the other list when one head is null')]},
    {skill:'Cycle repair',source:'https://stackoverflow.com/q/5607292',
     question:'A singly linked list may contain a loop. Describe how to detect it and remove the cycle without losing reachable nodes.',criteria:[
       criterion('Detect a repeated node using identity or two moving pointers.', 'Use fast and slow pointers and look for a meeting', 'Track visited node identities in a set', 'Advance the hare twice as fast as the tortoise until they meet'),
       criterion('Cut the link from the cycle predecessor back to its entry.', 'Find the last node in the cycle and set its next pointer to null', 'Clear the edge that returns to the loop entry', 'Keep the previous node and break its next link at the first repeated node')]}
  ]
};
