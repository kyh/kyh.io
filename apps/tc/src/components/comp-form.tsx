import { useEffect, useRef, useState } from "react";
import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
  Radio,
  RadioGroup,
} from "@headlessui/react";
import { NumericFormat } from "react-number-format";

import type { CompHooksType } from "#/lib/comp.ts";
import { CompModal } from "#/components/comp-modal.tsx";
import { FormField } from "#/components/form-field.tsx";
import { useModal } from "#/components/modal.tsx";
import { currencyInputFormatProps, staticInputFormatProps } from "#/lib/form-props.ts";
import { cn } from "cn";

interface Props {
  comp: CompHooksType;
}

const shareCalcTypeLabels = {
  current: "Growth Based",
  revenue: "Revenue Based",
};

export const CompForm = ({ comp }: Props) => {
  const [updateRequest, setUpdateRequest] = useState(0);
  const appliedRequest = useRef(0);
  const modalProps = useModal();

  const requestUpdate = () => {
    setUpdateRequest((n) => n + 1);
  };

  useEffect(() => {
    if (appliedRequest.current === updateRequest) {
      return;
    }

    appliedRequest.current = updateRequest;
    comp.updateData();
  }, [comp, updateRequest]);

  return (
    <>
      <div>
        <fieldset className="cash-section">
          <legend className="text-sm text-slate-300">Cash Compensation</legend>
          <div className="isolate mt-2 -space-y-px rounded-md shadow-xs">
            <FormField
              className="rounded-b-none"
              label="Base Salary"
              name="base"
              placeholder="$100,000.00"
            >
              {(fieldProps) => (
                <NumericFormat
                  {...currencyInputFormatProps}
                  value={comp.base}
                  onValueChange={({ value }) => {
                    comp.setBase(value);
                  }}
                  onBlur={requestUpdate}
                  {...fieldProps}
                />
              )}
            </FormField>
            <FormField
              className="rounded-none"
              label="Sign on bonus"
              name="signon"
              placeholder="$10,000.00"
            >
              {(fieldProps) => (
                <NumericFormat
                  {...currencyInputFormatProps}
                  value={comp.signOnBonus}
                  onValueChange={({ value }) => {
                    comp.setSignOnBonus(value);
                  }}
                  onBlur={requestUpdate}
                  {...fieldProps}
                />
              )}
            </FormField>
            <FormField
              className="rounded-t-none"
              label="Yearly bonus target"
              name="target"
              placeholder="$10,000.00"
            >
              {(fieldProps) => (
                <NumericFormat
                  {...currencyInputFormatProps}
                  value={comp.targetBonus}
                  onValueChange={({ value }) => {
                    comp.setTargetBonus(value);
                  }}
                  onBlur={requestUpdate}
                  {...fieldProps}
                />
              )}
            </FormField>
          </div>
        </fieldset>
        <fieldset className="equity-section mt-10">
          <legend className="flex w-full justify-between text-sm text-slate-300">
            <span>Equity Compensation</span>
            <RadioGroup
              className="flex gap-2"
              value={comp.shareType}
              onChange={(shareType) => {
                comp.setShareType(shareType);
                comp.setIso("");
                comp.setStrikePrice("");
                comp.setRsu("");
                comp.setExpectedGrowthMultiple("");
              }}
              onBlur={requestUpdate}
            >
              <Radio value="iso">
                {({ checked }) => (
                  <span className={cn("cursor-pointer transition", checked && "text-emerald-600")}>
                    ISO
                  </span>
                )}
              </Radio>
              <Radio value="rsu">
                {({ checked }) => (
                  <span className={cn("cursor-pointer transition", checked && "text-emerald-600")}>
                    RSU
                  </span>
                )}
              </Radio>
            </RadioGroup>
          </legend>
          {comp.shareType === "iso" && (
            <div className="isolate mt-2 -space-y-px rounded-md shadow-xs">
              <FormField
                className="rounded-b-none"
                label="Stock options per year"
                name="shares"
                placeholder="1,000"
              >
                {(fieldProps) => (
                  <NumericFormat
                    {...staticInputFormatProps}
                    value={comp.iso}
                    onValueChange={({ value }) => {
                      comp.setIso(value);
                    }}
                    onBlur={requestUpdate}
                    {...fieldProps}
                  />
                )}
              </FormField>
              <FormField
                className="rounded-t-none"
                label="Strike Price per share"
                name="strike"
                placeholder="$10"
              >
                {(fieldProps) => (
                  <NumericFormat
                    {...currencyInputFormatProps}
                    value={comp.strikePrice}
                    onValueChange={({ value }) => {
                      comp.setStrikePrice(value);
                    }}
                    onBlur={requestUpdate}
                    {...fieldProps}
                  />
                )}
              </FormField>
            </div>
          )}
          {comp.shareType === "rsu" && (
            <div className="isolate mt-2 -space-y-px rounded-md shadow-xs">
              <FormField label="Shares per year" name="shares" placeholder="1,000">
                {(fieldProps) => (
                  <NumericFormat
                    {...staticInputFormatProps}
                    value={comp.rsu}
                    onValueChange={({ value }) => {
                      comp.setRsu(value);
                    }}
                    onBlur={requestUpdate}
                    {...fieldProps}
                  />
                )}
              </FormField>
            </div>
          )}
        </fieldset>
        <fieldset className="equity-value-section mt-10">
          <legend className="flex w-full items-center justify-between text-sm text-slate-300">
            <div className="flex items-center">
              <span>Estimate Equity Value</span>
              <button
                type="button"
                className="estimate-modal-button p-1"
                onClick={() => {
                  modalProps.openModal();
                }}
              >
                <span className="sr-only">Find out for me</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </button>
            </div>
            <Listbox
              value={comp.shareCalcType}
              onChange={(shareCalcType) => {
                comp.setShareCalcType(shareCalcType);
                comp.setPreferredSharePrice("");
                comp.setExpectedGrowthMultiple("");
                comp.setSharesOutstanding("");
                comp.setExpectedRevenue("");
                comp.setRevenueMultiple("");
              }}
            >
              <div className="relative">
                <ListboxButton className="text-emerald-500">
                  {shareCalcTypeLabels[comp.shareCalcType]}
                </ListboxButton>
                <ListboxOptions className="ring-opacity-5 absolute right-0 z-10 mt-1 max-h-60 w-[200px] overflow-auto rounded-lg bg-black text-sm shadow-lg ring-1 ring-black focus:outline-hidden">
                  <ListboxOption
                    value="current"
                    className={({ focus }) =>
                      `relative cursor-pointer px-4 py-2 select-none ${
                        focus ? "bg-emerald-900 text-emerald-100" : ""
                      }`
                    }
                  >
                    Growth Based
                  </ListboxOption>
                  <ListboxOption
                    value="revenue"
                    className={({ focus }) =>
                      `relative cursor-pointer px-4 py-2 select-none ${
                        focus ? "bg-emerald-900 text-emerald-100" : ""
                      }`
                    }
                  >
                    Revenue Based
                  </ListboxOption>
                </ListboxOptions>
              </div>
            </Listbox>
          </legend>
          {comp.shareCalcType === "current" && (
            <div className="isolate mt-2 -space-y-px rounded-md shadow-xs">
              <FormField
                className="rounded-b-none"
                label={comp.shareType === "rsu" ? "Current Market Value" : "Preffered Stock Price"}
                name="preferredSharePrice"
                placeholder="$10.00"
              >
                {(fieldProps) => (
                  <NumericFormat
                    {...currencyInputFormatProps}
                    value={comp.preferredSharePrice}
                    onValueChange={({ value }) => {
                      comp.setPreferredSharePrice(value);
                    }}
                    onBlur={requestUpdate}
                    {...fieldProps}
                  />
                )}
              </FormField>
              <FormField
                className="rounded-t-none"
                label={
                  comp.shareType === "rsu"
                    ? "Expected Market Growth (per year)"
                    : "Expected Growth over 4 years"
                }
                name="revenue-multiple"
                placeholder={comp.shareType === "rsu" ? "30%" : "5x"}
              >
                {(fieldProps) => (
                  <NumericFormat
                    {...staticInputFormatProps}
                    allowNegative
                    suffix={comp.shareType === "rsu" ? "%" : "x"}
                    value={comp.expectedGrowthMultiple}
                    onValueChange={({ value }) => {
                      comp.setExpectedGrowthMultiple(value);
                    }}
                    onBlur={requestUpdate}
                    {...fieldProps}
                  />
                )}
              </FormField>
            </div>
          )}
          {comp.shareCalcType === "revenue" && (
            <div className="isolate mt-2 -space-y-px rounded-md shadow-xs">
              <FormField
                className="rounded-b-none"
                label="Shares Outstanding"
                name="outstanding"
                placeholder="10,000,000"
              >
                {(fieldProps) => (
                  <NumericFormat
                    {...staticInputFormatProps}
                    value={comp.sharesOutstanding}
                    onValueChange={({ value }) => {
                      comp.setSharesOutstanding(value);
                    }}
                    onBlur={requestUpdate}
                    {...fieldProps}
                  />
                )}
              </FormField>
              <FormField
                className="rounded-none"
                label="Expected Company Revenue"
                name="revenue"
                placeholder="$100,000,000"
              >
                {(fieldProps) => (
                  <NumericFormat
                    {...currencyInputFormatProps}
                    value={comp.expectedRevenue}
                    onValueChange={({ value }) => {
                      comp.setExpectedRevenue(value);
                    }}
                    onBlur={requestUpdate}
                    {...fieldProps}
                  />
                )}
              </FormField>
              <FormField
                className="rounded-t-none"
                label="Revenue Multiple"
                name="revenue-multiple"
                placeholder="15"
              >
                {(fieldProps) => (
                  <NumericFormat
                    {...staticInputFormatProps}
                    value={comp.revenueMultiple}
                    onValueChange={({ value }) => {
                      comp.setRevenueMultiple(value);
                    }}
                    onBlur={requestUpdate}
                    {...fieldProps}
                  />
                )}
              </FormField>
            </div>
          )}
        </fieldset>
      </div>
      <CompModal {...comp} {...modalProps} requestUpdate={requestUpdate} />
    </>
  );
};
