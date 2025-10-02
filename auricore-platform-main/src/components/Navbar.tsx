import { AuthContext } from '../App';
import { useContext } from 'react';

const Navbar = ({ shadow = true, displace = true }: { shadow?: boolean, displace?: boolean }) => {

    const { user } = useContext(AuthContext);

    return (
        <>
            {displace && <div className="h-20 w-full" />}
            <div className={`fixed inset-0 w-full flex h-20 items-center justify-between pr-12 py-2 z-40` + (shadow ? " shadow-md bg-neutral-50" : " bg-white")}>
                <div className="flex items-center">
                    <a href="/"><img alt="Auricore Logo" className="h-auto w-72 md:w-96 -ml-12" src="https://www.auricore.ai/imagelogo.svg" style={{ color: "transparent" }}></img></a>
                </div>

                <div className="flex items-center space-x-4">
                    <button className="p-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </button>
                    <a className="p-2" href={user ? "/profile" : "/login"}>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                    </a>
                </div>
            </div>
        </>
    )
}

export default Navbar