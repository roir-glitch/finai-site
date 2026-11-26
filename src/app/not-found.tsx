import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[680px] flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow">404</p>
      <h1 className="h-section mt-2">Page not found.</h1>
      <Link href="/" className="btn btn-primary btn-lg mt-8">
        Go to Home
      </Link>
    </main>
  );
}
