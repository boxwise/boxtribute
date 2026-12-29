import { CellContext } from "@tanstack/react-table";
import { chakra, Tooltip } from "@chakra-ui/react";
import { MdWarning } from "react-icons/md";
import { useAtomValue } from "jotai";
import { useNavigate } from "react-router-dom";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { useBeneficiariesViewUrlState } from "../hooks/useBeneficiariesViewUrlState";
import { BeneficiaryRow } from "./types";
import { formatAge } from "./transformers";
import { useTranslation } from "react-i18next";

export function SurnameCell({ getValue, row }: CellContext<BeneficiaryRow, string>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const { tab } = useBeneficiariesViewUrlState();
  return (
    <chakra.span display="inline-flex" alignItems="center" gap={1}>
      {!row.original.signed && (
        <Tooltip label={t("notSigned", "Not signed")}>
          <chakra.button
            type="button"
            display="inline-flex"
            cursor={tab === "active" ? "pointer" : undefined}
            // Deactivated beneficiaries cannot be edited
            onClick={
              tab === "active"
                ? (event) => {
                    event.stopPropagation();
                    navigate(`/bases/${baseId}/beneficiaries/${row.original.id}/edit`, {
                      state: { openPrivacyTab: true },
                    });
                  }
                : undefined
            }
          >
            <MdWarning aria-label={t("notSigned", "Not signed")} color="#DD6B20" size="1em" />
          </chakra.button>
        </Tooltip>
      )}
      <chakra.span fontWeight={row.original.isFamilyHead ? "bold" : "normal"}>
        {getValue()}
      </chakra.span>
    </chakra.span>
  );
}

export function FirstNameCell({ getValue, row }: CellContext<BeneficiaryRow, string>) {
  return (
    <chakra.span fontWeight={row.original.isFamilyHead ? "bold" : "normal"}>
      {getValue()}
    </chakra.span>
  );
}

export function AgeCell({ getValue }: CellContext<BeneficiaryRow, number | null>) {
  return <chakra.span>{formatAge(getValue())}</chakra.span>;
}

/** The dates of beneficiaries have no time information */
export function BeneficiaryDateCell({ getValue }: CellContext<BeneficiaryRow, Date | null>) {
  const value = getValue();
  return (
    <chakra.span>
      {value instanceof Date && !Number.isNaN(value.getTime())
        ? value.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          })
        : ""}
    </chakra.span>
  );
}
