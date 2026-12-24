import { Link } from 'react-router-dom'
import { ArrowUp } from 'lucide-react'
import { nav, site } from '../data/content'
import { scrollToTarget } from '../lib/scroll'
import { Decode, Magnetic } from './ui'

export default function Footer() {
  return (
    <footer className="relative z-10">
      <div className="container-x flex flex-col gap-8 border-t border-line py-10 md:flex-row md:items-center md:justify-between">
        <p className="text-muted">
          © {new Date().getFullYear()} {site.name}. All rights reserved.
        </p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {nav.map((n) => (
              <li key={n.hash}>
                <Link to={`/#${n.hash}`} className="hover:text-accent">
                  <Decode text={n.label} />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Magnetic className="self-start">
          <button type="button" onClick={() => scrollToTarget(0)} className="btn btn-ghost">
            Back to top <ArrowUp size={18} />
          </button>
        </Magnetic>
      </div>
    </footer>
  )
}
