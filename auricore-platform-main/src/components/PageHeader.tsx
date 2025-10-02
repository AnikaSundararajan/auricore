import SearchBox from "./SearchBox";
import { AuthContext } from '../App';
import { useContext } from 'react';

// Main Header component
export default function PageHeader() {
  
  const { user } = useContext(AuthContext);

  return (
    <header className="w-full pb-6">
      <div className="max-w-7xl mx-auto px-6">
        {/* Top row with logo and profile */}
        <div className="flex justify-between items-center">
          {/* Logo - centered with invisible spacer */}
          <div className="flex-1"></div>

          <a
            href="/"
            className="flex-shrink-0 transition-opacity duration-200 pt-10"
          >
            <img
              src="src/assets/auricore-logo.png"
              alt="AURICORE"
              className="h-16"
            />
          </a>

          {/* Profile Icon */}
          <div className="flex-1 flex justify-end">

            <a 
              href={user ? "/profile" : "/login"}
              className="p-2 hover:opacity-60 rounded-full transition-colors duration-200"
            >
              <img
                src="src/assets/profile-icon.png"
                alt="Profile"
                className="w-8 h-8"
              />
            </a>
          </div>
        </div>

        {/* Search bar row - centered */}
        <div className="flex justify-center">
          <SearchBox />
        </div>
      </div>
    </header>
  );
}