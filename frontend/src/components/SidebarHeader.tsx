import type { HeaderProps } from '../themes/slots'
import { BrandMark } from './icons'

/** The default sidebar header; a theme can replace it through its `Header` slot. */
export function SidebarHeader({ mock }: HeaderProps) {
  return (
    <header className="sidebar__header">
      <BrandMark className="sidebar__brand" size={36} />
      <div>
        <h1>Weather-Aware Truck Routing</h1>
        <p>Pick the safest route by weather, load weight and travel time.</p>
        {mock && <span className="sidebar__mock">Mock data</span>}
      </div>
    </header>
  )
}
