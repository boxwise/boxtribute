import { Box } from "@chakra-ui/react";
import { RiTeamLine } from "react-icons/ri";
import { ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { IDropdownOption } from "@boxtribute/shared-components/form/SelectField";
import { FilteringSortingTable } from "components/Table/Table";
import MultiSelectActionButton from "./MultiSelectActionButton";
import { formatDisplayDate } from "./transformers";
import { useTranslation } from "react-i18next";

export interface IServiceUsage {
  service: { name: string };
  usedOn: string;
  registeredBy?: { name?: string | null } | null;
}

interface IServicesTabProps {
  serviceOptions: IDropdownOption[];
  serviceUsages: IServiceUsage[];
  onRegisterServices: (serviceIds: string[]) => void;
}

const columnHelper = createColumnHelper<IServiceUsage>();

const columns: ColumnDef<IServiceUsage, any>[] = [
  columnHelper.accessor((usage) => usage.service.name, {
    id: "service",
    header: "Service",
    cell: ({ row }) => row.original.service.name,
  }),
  columnHelper.accessor((usage) => usage.usedOn, {
    id: "usedOn",
    header: "Used On",
    cell: ({ row }) => formatDisplayDate(row.original.usedOn),
  }),
  columnHelper.accessor((usage) => usage.registeredBy?.name, {
    id: "registeredBy",
    header: "Registered By",
    cell: ({ row }) => row.original.registeredBy?.name,
  }),
];

function ServicesTab({ serviceOptions, serviceUsages, onRegisterServices }: IServicesTabProps) {
  const { t } = useTranslation();
  return (
    <Box>
      <Box mb={4}>
        <MultiSelectActionButton
          label={t("useServices", "Use Services")}
          icon={<RiTeamLine />}
          testId="use-services-button"
          placeholder={t("typeToFindServices", "Type to find services")}
          options={serviceOptions}
          onConfirm={onRegisterServices}
        />
      </Box>
      <FilteringSortingTable
        testId="services-table"
        columns={columns}
        tableData={serviceUsages}
        initialState={{ sorting: [{ id: "usedOn", desc: true }] }}
      />
    </Box>
  );
}

export default ServicesTab;
