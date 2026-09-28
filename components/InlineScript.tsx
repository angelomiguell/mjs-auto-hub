// Runs before the first paint on full page loads. React only warns about <script> on the client,
// so the tag becomes inert text there (the pattern from Next's "preventing flash" guide).
export default function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
