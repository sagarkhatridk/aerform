import { Button } from '../components/ui/primitives.jsx'

export default function NotFound() {
  return (
    <section data-tone="dark" className="flex min-h-[90svh] items-end bg-graphite pb-[12vh] pt-[calc(var(--header-h)+12vh)] text-chalk">
      <div className="frame">
        <p className="label-num text-silver">ERR 404</p>
        <h1 className="display-xl mt-6">Off the<br />map.</h1>
        <p className="lede mt-8">This page has moved, or never existed.</p>
        <div className="mt-10"><Button to="/">Return home</Button></div>
      </div>
    </section>
  )
}
