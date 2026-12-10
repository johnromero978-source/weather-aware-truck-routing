import { SignArrow } from './sign/Glyphs'
import './SidebarHeader.css'

interface SidebarHeaderProps {
  /** True while the app runs on sample data instead of the backend. */
  mock: boolean
}

/** The header is an overhead guide sign hanging from the top of the sidebar. */
export function SidebarHeader({ mock }: SidebarHeaderProps) {
  return (
    <header className="sidebar__header">
      <div className="sidebar__sign">
        <div>
          <h1>Weather-Aware Truck Routing</h1>
          <p>Pick the safest route by weather, load weight and travel time.</p>
        </div>
        <SignArrow />
      </div>
      {mock && <span className="sidebar__mock">Mock data</span>}
    </header>
  )
}
