import { useCallback, useEffect, useState } from "react";
import { VStack, Button, Box, SimpleGrid } from "@chakra-ui/react";
import MultiSelectFilter from "@boxtribute/shared-components/statviz/components/filter/MultiSelectFilter";
import type { IFilterValue } from "@boxtribute/shared-components/statviz/components/filter/MultiSelectFilter";
import type { ShipmentColumnFilter, ShipmentFilterId } from "./types";
import { useTranslation } from "react-i18next";
import i18next from "@boxtribute/shared-components/utils/i18n";

const shipmentStateOptions: IFilterValue[] = [
  {
    get label() {
      return i18next.t("preparing", "Preparing");
    },
    value: "Preparing",
    urlId: "Preparing",
  },
  {
    get label() {
      return i18next.t("sent", "Sent");
    },
    value: "Sent",
    urlId: "Sent",
  },
  {
    get label() {
      return i18next.t("receiving", "Receiving");
    },
    value: "Receiving",
    urlId: "Receiving",
  },
  {
    get label() {
      return i18next.t("completed2", "Completed");
    },
    value: "Completed",
    urlId: "Completed",
  },
  {
    get label() {
      return i18next.t("canceled", "Canceled");
    },
    value: "Canceled",
    urlId: "Canceled",
  },
  {
    get label() {
      return i18next.t("lost", "Lost");
    },
    value: "Lost",
    urlId: "Lost",
  },
];

interface ShipmentFilterProps {
  isOpen: boolean;
  onClose: () => void;
  columnFilters: ShipmentColumnFilter[];
  onApplyFilters: (filters: ShipmentColumnFilter[]) => void;
  sourceBaseOptions: IFilterValue[];
  targetBaseOptions: IFilterValue[];
}

export function ShipmentFilter({
  isOpen,
  onClose,
  columnFilters,
  onApplyFilters,
  sourceBaseOptions,
  targetBaseOptions,
}: ShipmentFilterProps) {
  const { t } = useTranslation();
  const [stagedFilters, setStagedFilters] = useState<Partial<Record<ShipmentFilterId, string[]>>>(
    {},
  );

  useEffect(() => {
    if (isOpen) {
      const filtersMap: Partial<Record<ShipmentFilterId, string[]>> = {};
      columnFilters.forEach((filter) => {
        if (filter.value == null) {
          return;
        }
        filtersMap[filter.id] = Array.isArray(filter.value)
          ? filter.value.map(String)
          : [String(filter.value)];
      });
      setStagedFilters(filtersMap);
    }
  }, [isOpen, columnFilters]);

  const handleFilterChange = useCallback((filterId: ShipmentFilterId, values: string[]) => {
    setStagedFilters((prev) => ({
      ...prev,
      [filterId]: values,
    }));
  }, []);

  const handleApply = useCallback(() => {
    const filters: ShipmentColumnFilter[] = (
      Object.entries(stagedFilters) as Array<[ShipmentFilterId, string[]]>
    )
      .filter(([, value]) => value.length > 0)
      .map(([id, value]) => ({ id, value }));
    onApplyFilters(filters);
    onClose();
  }, [stagedFilters, onApplyFilters, onClose]);

  const handleClear = useCallback(() => {
    setStagedFilters({});
  }, []);

  return (
    <VStack spacing={4} align="stretch">
      <SimpleGrid spacing={4}>
        <MultiSelectFilter
          fieldLabel={t("sentFrom", "Sent from")}
          values={sourceBaseOptions}
          filterId="sourceBaseOrg"
          filterValue={sourceBaseOptions.filter((o) =>
            stagedFilters.sourceBaseOrg?.includes(o.value),
          )}
          onFilterChange={(selected) =>
            handleFilterChange(
              "sourceBaseOrg",
              selected.map((s) => s.value),
            )
          }
          placeholder={t("all", "All")}
        />

        <MultiSelectFilter
          fieldLabel={t("sentTo", "Sent to")}
          values={targetBaseOptions}
          filterId="targetBaseOrg"
          filterValue={targetBaseOptions.filter((o) =>
            stagedFilters.targetBaseOrg?.includes(o.value),
          )}
          onFilterChange={(selected) =>
            handleFilterChange(
              "targetBaseOrg",
              selected.map((s) => s.value),
            )
          }
          placeholder={t("all", "All")}
        />

        <MultiSelectFilter
          fieldLabel={t("status2", "Status")}
          values={shipmentStateOptions}
          filterId="state"
          filterValue={shipmentStateOptions.filter((o) => stagedFilters.state?.includes(o.value))}
          onFilterChange={(selected) =>
            handleFilterChange(
              "state",
              selected.map((s) => s.value),
            )
          }
          placeholder={t("all", "All")}
        />
      </SimpleGrid>

      <Box pt={4}>
        <VStack spacing={3}>
          <Button
            colorScheme="blue"
            onClick={handleApply}
            width="100%"
            data-testid="shipment-filter-apply"
          >
            {t("apply", "Apply")}
          </Button>
          <Button
            variant="outline"
            onClick={handleClear}
            width="100%"
            data-testid="shipment-filter-clear"
          >
            {t("clearFilters", "Clear filters")}
          </Button>
        </VStack>
      </Box>
    </VStack>
  );
}
