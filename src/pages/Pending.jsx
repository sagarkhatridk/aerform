import { Button } from '../components/ui/primitives.jsx'
import PageIntro from '../components/sections/PageIntro.jsx'

export const HOLDING = 'This part of the experience is in the studio.'

/** Holding page for routes built in a later phase. */
export default function Pending({ title }) {
  return (
    <PageIntro title={title} lede={HOLDING} className="flex min-h-[80svh] items-end">
      <Button to="/">Back to home</Button>
    </PageIntro>
  )
}
