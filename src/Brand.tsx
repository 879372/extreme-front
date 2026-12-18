export default function Brand({ href = "/" }: { href?: string }) {
  return <a className="brand" href={href}><img src="/favicon.svg" alt="" />Kaibez</a>;
}
