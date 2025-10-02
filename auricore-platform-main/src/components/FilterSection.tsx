import Skeleton from "react-loading-skeleton";

const FilterSection = ({ title, items, selectedItems, onItemToggle }: {
  title: string;
  items: string[];
  selectedItems: string[];
  onItemToggle: (item: string) => void;
}) => {
  const toSentenceCase = (str: string) => {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };
  const toTitleCase = (str: string) => {
    return str.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };
  return (
    <div className="mb-0 border-0 overflow-hidden py-2 w-48">
      {/* Fixed height header */}
      <div className="bg-[#ededed] px-3 py-2">
        <h3 className="font-light text-neutral-700 text-xs uppercase tracking-wider">
          {title}
        </h3>
      </div>

      {/* Fixed height scrollable content area */}
      <div className="h-40 overflow-y-auto">
        <div className="px-4">
          {items.length > 0 ? items.map(item => (
            <button
              key={item}
              onClick={() => onItemToggle(item)}
              className={`block w-full text-left text-base px-0 py-2 font-light text-s transition-colors ${selectedItems.includes(item)
                ? 'text-black underline decoration-1'
                : 'text-[rgb(135,135,135)] hover:text-black'
                }`}
            >
              {toTitleCase(item)}
            </button>
          )) : (
            <div className="mt-2">
              <Skeleton
                count={4}
                height={24}
                className="mb-2"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FilterSection;