// A Connections card's title: the service's own icon (in its card only, as handed out: brands/BRANDS.md) and its full name.
export function ServiceTitle({ icon, name }: { icon: string; name: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <img src={icon} alt="" className="size-7 shrink-0 rounded-lg" />
      <span>{name}</span>
    </span>
  )
}
