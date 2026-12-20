export default function CoffeeAnimation() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden opacity-20"
    >
      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-amber-200/40 blur-3xl" />
      <div className="absolute top-1/2 -right-24 w-80 h-80 rounded-full bg-coffee-brown/15 blur-3xl" />
      <div className="absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-amber-300/30 blur-3xl" />
    </div>
  )
}