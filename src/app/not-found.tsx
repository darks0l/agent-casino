import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6">
      <p className="font-pixel text-xs uppercase tracking-widest text-amber-500">Record Not Found</p>
      <p className="mt-3 text-sm text-slate-300">
        This bet could not be found in the current query window.
      </p>
      <Link href="/" className="mt-4 inline-block text-sm text-amber-400 underline">
        Back to floor
      </Link>
    </div>
  );
}
