import { Box } from "@chakra-ui/react";
import { RiTeamLine } from "react-icons/ri";
import { IDropdownOption } from "@boxtribute/shared-components/form/SelectField";
import MultiSelectActionButton from "./MultiSelectActionButton";
import SortableTable, { ISortableColumn } from "./SortableTable";
import { formatDisplayDate } from "./transformers";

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

const columns: ISortableColumn<IServiceUsage>[] = [
  {
    id: "service",
    header: "Service",
    render: (usage) => usage.service.name,
    sortValue: (usage) => usage.service.name,
  },
  {
    id: "usedOn",
    header: "Used On",
    render: (usage) => formatDisplayDate(usage.usedOn),
    sortValue: (usage) => usage.usedOn,
  },
  {
    id: "registeredBy",
    header: "Registered By",
    render: (usage) => usage.registeredBy?.name,
    sortValue: (usage) => usage.registeredBy?.name,
  },
];

function ServicesTab({ serviceOptions, serviceUsages, onRegisterServices }: IServicesTabProps) {
  return (
    <Box>
      <Box mb={4}>
        <MultiSelectActionButton
          label="Use Services"
          icon={<RiTeamLine />}
          testId="use-services-button"
          placeholder="Type to find services"
          options={serviceOptions}
          onConfirm={onRegisterServices}
        />
      </Box>
      <SortableTable
        testId="services-table"
        columns={columns}
        rows={serviceUsages}
        getRowId={(usage, index) => `${usage.service.name}-${usage.usedOn}-${index}`}
        defaultSort={{ columnId: "usedOn", descending: true }}
      />
    </Box>
  );
}

export default ServicesTab;
