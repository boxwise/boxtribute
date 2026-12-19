import { Wrap, WrapItem } from "@chakra-ui/react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { DateField } from "../../..";
import { date2String } from "../../../utils/helpers";
import { trackFilter } from "../../utils/analytics/heap";
import { useTranslation } from "react-i18next";
import i18next from "../../../utils/i18n";

export const FilterCreatedOnFormScheme = z.object({
  from: z
    .date({
      error: (issue) =>
        issue.input === undefined
          ? undefined
          : i18next.t("pleaseEnterAValidDate", "Please enter a valid date"),
    })
    .transform((value) => value?.toISOString().substring(0, 10))
    .optional(),
  to: z
    .date({
      error: (issue) =>
        issue.input === undefined
          ? undefined
          : i18next.t("pleaseEnterAValidDate", "Please enter a valid date"),
    })
    .transform((value) => value?.toISOString().substring(0, 10))
    .optional(),
});

export type ITimeRangeSelection = z.infer<typeof FilterCreatedOnFormScheme>;

export default function TimeRangeSelect() {
  const { t } = useTranslation();
  const {
    register,
    watch,
    control,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(FilterCreatedOnFormScheme),
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const toFormValue = watch("to");
  const fromFormValue = watch("from");

  useEffect(() => {
    const currentQuery = searchParams.toString();
    const newSearchParams = searchParams;

    const from = searchParams.get("from")!;
    const to = searchParams.get("to")!;

    if (toFormValue === undefined) {
      setValue("to", to as unknown as Date);
    }

    if (fromFormValue === undefined) {
      setValue("from", from as unknown as Date);
    }

    if (toFormValue && date2String(new Date(toFormValue)) !== to) {
      const newToDate = date2String(new Date(toFormValue));
      newSearchParams.delete("to");
      newSearchParams.append("to", newToDate);
      trackFilter({ filterId: "timeRange", newToDate, from });
    }

    if (fromFormValue && date2String(new Date(fromFormValue)) !== from) {
      const newFromDate = date2String(new Date(fromFormValue));
      newSearchParams.delete("from");
      newSearchParams.append("from", newFromDate);
      trackFilter({
        filterId: "timeRange",
        from: newFromDate,
        to,
      });
    }

    if (newSearchParams.toString() !== currentQuery) {
      setSearchParams(newSearchParams);
    }
  }, [searchParams, setValue, setSearchParams, fromFormValue, toFormValue]);

  return (
    <form id="filter">
      <Wrap>
        <WrapItem>
          <DateField
            fieldId="from"
            fieldLabel={t("from2", "from")}
            errors={errors}
            control={control}
            register={register}
            isRequired={false}
            maxDate={date2String(new Date())}
            minDate="2023-01-01"
          />
        </WrapItem>
        <WrapItem>
          <DateField
            fieldId="to"
            fieldLabel={t("to2", "to")}
            errors={errors}
            control={control}
            register={register}
            isRequired={false}
            maxDate={date2String(new Date())}
            minDate="2023-01-01"
          />
        </WrapItem>
      </Wrap>
    </form>
  );
}
