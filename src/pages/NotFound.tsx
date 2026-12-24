import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useSeo } from '../lib/useSeo'

export default function NotFound() {
  useSeo('Page not found')
  return (
    <section data-tone="night" data-stop="disk" data-anchor="#lost" className="relative container-x flex min-h-svh flex-col items-start justify-center">
      <div id="lost" aria-hidden="true" className="absolute top-[14svh] right-[8vw] h-[70svh] w-[70svh]" />
      <p className="font-extrabold [font-stretch:75%] text-[clamp(5rem,3rem+12vw,12rem)] leading-none text-accent">
        404
      </p>
      <h1 className="mt-4 h-item">Signal lost.</h1>
      <p className="mt-3 max-w-md text-muted">The page you’re looking for doesn’t exist or has moved.</p>
      <Link to="/" className="btn btn-primary mt-8">
        <ArrowLeft size={16} /> Back home
      </Link>
    </section>
  )
}
