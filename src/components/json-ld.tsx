/**
 * Emits a Schema.org JSON-LD script. Server component; safe to drop into any
 * page or layout. `<` is escaped so the serialized JSON can never break out
 * of the script element.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
