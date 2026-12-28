import ErrorView from "@/components/errors/ErrorView";

// An unknown or draft slug in this group (the page calls notFound()): the 404 in this group's shell and language.
export default function NotFound() {
  return <ErrorView mode="philosopher" code="404" />;
}
