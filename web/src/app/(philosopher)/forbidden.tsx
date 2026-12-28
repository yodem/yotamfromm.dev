import ErrorView from "@/components/errors/ErrorView";

// forbidden() inside this group: a real HTTP 403. Nothing public calls it yet (drafts stay 404); the e2e trigger does.
export default function Forbidden() {
  return <ErrorView mode="philosopher" code="403" />;
}
