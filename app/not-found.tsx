import Link from "next/link";
import { T } from "@/components/i18n";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-4xl">
        <T k="page.missing" />
      </h1>
      <p className="mt-3 mb-6 text-muted">
        <T k="page.missing.text" />
      </p>
      <Link href="/" className="btn btn-primary">
        <T k="page.missing.link" />
      </Link>
    </div>
  );
}
