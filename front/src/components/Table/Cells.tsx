import { CellContext } from "@tanstack/react-table";
import { isDate } from "date-fns";
import {
  Box,
  chakra,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
} from "@chakra-ui/react";
import { BsFillCheckCircleFill } from "react-icons/bs";
import { useTranslation } from "react-i18next";

export function DateCell({ getValue }: CellContext<any, any>) {
  return <DateText value={getValue()} />;
}

export function formatDateText(value: unknown): string {
  if (!isDate(value) || value.getTime() <= new Date(0).getTime()) return "";
  return value.toLocaleString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DateText({ value }: { value: unknown }) {
  return <chakra.span>{formatDateText(value)}</chakra.span>;
}

export function ProductWithSPCheckmarkCell({ getValue, row }: CellContext<any, any>) {
  return (
    <ProductNameWithSPCheckmark
      name={getValue()}
      isPartOfStandard={Boolean(row.original.isStandard || row.original.containsStandardProduct)}
    />
  );
}

export function ProductNameWithSPCheckmark({
  name,
  isPartOfStandard,
}: {
  name: string;
  isPartOfStandard: boolean;
}) {
  const { t } = useTranslation();
  return (
    <chakra.span display="flex" gap={2}>
      {name}{" "}
      {isPartOfStandard && (
        <Popover closeOnEsc closeOnBlur isLazy>
          <PopoverTrigger>
            <Box onClick={(e) => e.stopPropagation()}>
              <BsFillCheckCircleFill color="#659A7E" size={18} />
            </Box>
          </PopoverTrigger>
          <PopoverContent w={"100%"}>
            <PopoverArrow />
            <PopoverBody onClick={(e) => e.stopPropagation()}>
              {t(
                "thisProductIsPartOfTheAssortStandard",
                "This product is part of the ASSORT standard",
              )}
            </PopoverBody>
          </PopoverContent>
        </Popover>
      )}
    </chakra.span>
  );
}
