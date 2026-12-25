import { shots } from '../data/shots'

/** A project picture: a blurred preview at once, then the smallest file that is sharp at this size. */
export default function Shot({ src, alt, sizes, eager = false, className = '', style }: { src: string; alt: string; sizes: string; eager?: boolean; className?: string; style?: React.CSSProperties }) {
  const [width, blur] = shots[src] ?? []
  return (
    <img
      // srcSet and sizes come before src, or Safari fetches the large file first
      srcSet={width ? `${src.replace('.webp', '-small.webp')} ${width / 2}w, ${src} ${width}w` : undefined}
      sizes={width ? sizes : undefined}
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`h-full w-full bg-cover object-cover ${className}`}
      style={{ backgroundImage: blur && `url(${blur})`, ...style }}
    />
  )
}
