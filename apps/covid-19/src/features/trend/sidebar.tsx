import { cn } from "cn";
import { Loader } from "#/components/loader.tsx";
import { Progress } from "#/components/progress.tsx";
import type { Day, StateDay } from "#/utils/daily.ts";
import { formatNumber } from "#/utils/formatter.ts";
import { stateAbbrevToFullname } from "#/utils/map-utils.ts";

interface SidebarProps {
  states: readonly string[];
  isLoading: boolean;
  selectedState: string | undefined;
  onSelectState: (state: string | undefined) => void;
  statesDailyData: ReadonlyMap<string, readonly StateDay[]>;
  usDailyData: readonly Day[];
}

export const Sidebar = ({
  states,
  isLoading,
  selectedState,
  onSelectState,
  statesDailyData,
  usDailyData,
}: SidebarProps) => {
  const lastUSDay = usDailyData.at(-1);

  return (
    <>
      <section className="sidebar mr-10 hidden w-64 rounded-sm border border-gray-700 sm:block">
        {isLoading ? (
          <Loader width="100%" height="100%">
            <rect x="0" y="0" width="100%" height="70" />
            <rect x="0" y="71" width="100%" height="70" />
            <rect x="0" y="142" width="100%" height="70" />
            <rect x="0" y="213" width="100%" height="70" />
            <rect x="0" y="284" width="100%" height="70" />
            <rect x="0" y="355" width="100%" height="70" />
            <rect x="0" y="426" width="100%" height="70" />
            <rect x="0" y="497" width="100%" height="70" />
          </Loader>
        ) : (
          <ul className="divide-y divide-gray-700 border-b border-gray-700">
            {states.map((state) => {
              const lastDay = statesDailyData.get(state)?.at(-1);

              return (
                <li key={state}>
                  <button
                    className={cn(
                      "w-full p-4 text-left text-sm transition duration-150 ease-in-out focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-300",
                      selectedState === state ? "bg-gray-800" : "",
                      "hover:bg-gray-800",
                    )}
                    type="button"
                    key={state}
                    onClick={() => {
                      onSelectState(state);
                    }}
                  >
                    <div className="mb-2 flex justify-between">
                      <span>{stateAbbrevToFullname.get(state)}</span>
                      <span>{formatNumber(lastDay?.positive)}</span>
                    </div>
                    <Progress value={lastDay?.positive ?? 0} total={lastUSDay?.positive ?? 0} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section className="mb-4 px-4 sm:hidden">
        {isLoading ? (
          <Loader width="100%" height="36">
            <rect x="0" y="0" rx="5" ry="5" width="100%" height="100%" />
          </Loader>
        ) : (
          <select
            aria-label="Country or state"
            className="form-select whitespace-no-wrap w-full rounded-md border border-gray-400 bg-gray-900 px-4 py-2 text-base font-medium transition duration-150 ease-in-out hover:bg-gray-800 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-300"
            value={selectedState ?? ""}
            onChange={(event) => {
              const { value } = event.target;

              onSelectState(value === "" ? undefined : value);
            }}
          >
            <option value="">United States</option>
            <optgroup label="States">
              {states.map((state) => (
                <option value={state} key={state}>
                  {stateAbbrevToFullname.get(state)}
                </option>
              ))}
            </optgroup>
          </select>
        )}
      </section>
    </>
  );
};
