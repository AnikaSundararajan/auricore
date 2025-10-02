// Label for form inputs
// From the styles of the current Auricore website form

import type { ReactNode } from "react"

const Label = ({ children }: { children: ReactNode }) => {
    return (
        <label className="block text-sm font-semibold text-neutral-700 mb-1">{children}</label>
    )
}

export default Label