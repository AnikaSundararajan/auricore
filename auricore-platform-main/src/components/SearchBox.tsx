import { useState, useRef, type KeyboardEvent, type DragEvent, type ChangeEvent } from 'react';
import { Camera, Search, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function SearchBox() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showImagePopup, setShowImagePopup] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleSearch = (e: KeyboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      console.log('Searching for:', query);
      // Navigate to search results page with the query as a parameter
      navigate(`/search-results?q=${encodeURIComponent(query)}`);
    }
  };

  const handleImageSearch = () => {
    setShowImagePopup(true);
  };

  const closePopup = () => {
    setShowImagePopup(false);
    setIsDragging(false);
    setFileError(false);
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      closePopup();
    }
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setFileError(false);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    const imageFiles = files.filter(file =>
      ['image/png', 'image/jpg', 'image/jpeg'].includes(file.type) ||
      file.name.toLowerCase().match(/\.(png|jpg|jpeg|img)$/)
    );

    if (imageFiles.length > 0) {
      console.log('Dropped image files:', imageFiles);
      setFileError(false);
      // Handle the uploaded files here
      closePopup();
    } else if (files.length > 0) {
      // Files were dropped but none were valid image files
      setFileError(true);
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      console.log('Selected image files:', files);
      // Handle the uploaded files here
      closePopup();
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <>
      <div className="w-full max-w-4xl mx-auto p-4">
        <div className="relative">
          <div className="flex items-center bg-white rounded-full focus-within:shadow-lg shadow-sm border border-gray-200 overflow-hidden">
            {/* Search Icon */}
            <div className="pl-6 pr-3 py-4">
              <Search className="w-5 h-5 text-neutral-400" />
            </div>

            {/* Search Input */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(e)}
              placeholder=""
              className="flex-1 py-4 px-2 text-base text-neutral-700 bg-transparent border-none outline-none focus:ring-0"
            />

            {/* Search by Image Button */}
            <button
              type="button"
              onClick={handleImageSearch}
              className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-full mx-2 transition-colors duration-200 text-sm font-medium whitespace-nowrap"
            >
              <Camera/> 
            </button>
          </div>
        </div>
      </div>

      {/* Image Upload Popup */}
      {showImagePopup && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={handleOverlayClick}
        >
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
            {/* Upload Area */}
            <div className="p-8">
              <div
                className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${isDragging
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-300 bg-neutral-50'
                  }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <div className="flex justify-center mb-4">
                  <Upload className="w-12 h-12 text-blue-500" />
                </div>
                <p className="text-xl text-blue-500 mb-2">
                  Drop your image here, or{' '}
                  <button
                    onClick={handleBrowseClick}
                    className="underline hover:no-underline font-medium"
                  >
                    browse
                  </button>
                </p>
                <p className={`text-sm ${fileError ? 'text-red-500' : 'text-neutral-400'
                  }`}>
                  {fileError
                    ? 'Please upload a .png, .jpg, or .jpeg file.'
                    : 'Supports .png, .jpg, .jpeg'
                  }
                </p>
              </div>
            </div>

            {/* Hidden File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.img,image/png,image/jpg,image/jpeg"
              onChange={handleFileSelect}
              className="hidden"
              multiple={false}
            />
          </div>
        </div>
      )}
    </>
  );
}