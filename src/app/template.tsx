// Re-mounts on every navigation, so each page fades up gently as it opens.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="fade-up">{children}</div>;
}
