import { ReactElement, useMemo, useState } from "react";
import {
  Button,
  ButtonGroup,
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  useMediaQuery,
} from "@chakra-ui/react";
import { AddIcon } from "@chakra-ui/icons";
import { useNavigate } from "react-router-dom";
import { ColumnDef, Row } from "@tanstack/react-table";
import { BiSolidTagX, BiTag, BiUndo } from "react-icons/bi";
import {
  RiCoinsLine,
  RiDeleteBin6Line,
  RiTeamLine,
  RiUserAddLine,
  RiUserUnfollowLine,
} from "react-icons/ri";
import { SlOptions } from "react-icons/sl";
import { IDropdownOption } from "components/Form/SelectField";
import GenericExportToCsvButton from "components/ExportToCsvButton";
import { PAGE_SIZE } from "views/Boxes/boxesViewUrlState";
import { EXPORT_BENEFICIARY_ROWS_TO_CSV_QUERY } from "../BeneficiariesView";
import { BeneficiariesTab } from "../beneficiariesViewUrlState";
import GiveCreditModal from "./GiveCreditModal";
import { useBeneficiariesActions } from "../hooks/useBeneficiariesActions";
import { BeneficiaryRow } from "./types";
import { FilterBeneficiaryInput } from "./transformers";
import MultiSelectActionButton from "./MultiSelectActionButton";
import BeneficiariesStatusDialog from "./BeneficiariesStatusDialog";
import { useTranslation } from "react-i18next";

type IActions = ReturnType<typeof useBeneficiariesActions>;

interface IBeneficiariesActionsProps {
  baseId: string;
  currencyName: string;
  tab: BeneficiariesTab;
  /** Rows selected on the current page. With select-all, these are all rows of the page. */
  selectedRows: Row<BeneficiaryRow>[];
  /** Number of selected beneficiaries. With select-all, this is the total of the tab. */
  selectedCount: number;
  isSelectAll: boolean;
  filters: FilterBeneficiaryInput;
  columns: ColumnDef<BeneficiaryRow, any>[];
  tagOptions: IDropdownOption[];
  serviceOptions: IDropdownOption[];
  actions: IActions;
}

/** Whether all selected beneficiaries are on the current page */
const isSelectionLoaded = (isSelectAll: boolean, selectedCount: number) =>
  !isSelectAll || selectedCount <= PAGE_SIZE;

const protectCsvValue = (value: string | null | undefined) =>
  value?.match(/^[=+\-@]/) ? `'${value}` : (value ?? "");

/** Columns of the fields that can be enabled per base. Their order matches the export. */
const OPTIONAL_EXPORT_COLUMN_IDS = [
  "email",
  "phoneNumber",
  "customTextField1",
  "customTextField2",
  "customNumberField",
  "customDateField",
];

const exportValue = (row: BeneficiaryRow, id: string) => {
  switch (id) {
    case "groupIdentifier":
      return protectCsvValue(row.groupIdentifier);
    case "firstName":
      return protectCsvValue(row.firstName);
    case "lastName":
      return protectCsvValue(row.lastName);
    case "gender":
      return protectCsvValue(row.gender);
    case "age":
      return row.age == null ? "" : Math.floor(row.age / 365.25);
    case "tags":
      return protectCsvValue(row.tags.map((tag) => tag.name).join(","));
    case "comment":
      return protectCsvValue(row.comment);
    case "familyId":
      return row.familyHeadId ?? row.id;
    case "headOfFamily":
      return row.familyHeadId == null ? "yes" : "no";
    case "email":
      return protectCsvValue(row.email);
    case "phoneNumber":
      return protectCsvValue(row.phoneNumber);
    case "customTextField1":
      return protectCsvValue(row.customTextField1);
    case "customTextField2":
      return protectCsvValue(row.customTextField2);
    case "customNumberField":
      return row.customNumberField ?? "";
    case "customDateField":
      return row.customDateField == null ? "" : row.customDateField.toJSON().slice(0, 10);
    default:
      return "";
  }
};

function ExportButton({
  baseId,
  selectedRows,
  selectedCount,
  isSelectAll,
  filters,
  columns,
}: Pick<
  IBeneficiariesActionsProps,
  "baseId" | "selectedRows" | "selectedCount" | "isSelectAll" | "filters" | "columns"
>) {
  const { t } = useTranslation();
  const filename = `Beneficiaries_${new Date().toJSON().slice(0, 10)}_${new Date().valueOf()}`;
  const exportedColumns = useMemo(
    () => [
      {
        label: String(
          columns.find((column) => column.id === "groupIdentifier")?.header ?? "Group identifier",
        ),
        key: "groupIdentifier",
      },
      { label: t("firstname", "Firstname"), key: "firstName" },
      { label: t("surname", "Surname"), key: "lastName" },
      { label: t("gender", "Gender"), key: "gender" },
      { label: t("age", "Age"), key: "age" },
      { label: t("tags", "Tags"), key: "tags" },
      { label: t("comments", "Comments"), key: "comment" },
      { label: t("boxtributeFamilyId", "Boxtribute family ID"), key: "familyId" },
      { label: t("headOfFamily", "Head of family"), key: "headOfFamily" },
      // Optional fields are only exported if they are enabled for the base, i.e. if their column exists
      ...OPTIONAL_EXPORT_COLUMN_IDS.flatMap((id) => {
        const column = columns.find((c) => c.id === id);
        return column ? [{ label: String(column.header), key: id }] : [];
      }),
    ],
    [columns, t],
  );
  const data = useMemo(
    () =>
      selectedRows.map(({ original }) =>
        Object.fromEntries(exportedColumns.map(({ key }) => [key, exportValue(original, key)])),
      ),
    [selectedRows, exportedColumns],
  );

  return (
    <GenericExportToCsvButton
      data={data}
      headers={exportedColumns}
      filename={filename}
      isDisabled={selectedCount === 0}
      serverSideExport={
        isSelectionLoaded(isSelectAll, selectedCount)
          ? undefined
          : {
              query: EXPORT_BENEFICIARY_ROWS_TO_CSV_QUERY,
              variables: { baseId: Number(baseId), filters },
              field: "exportBeneficiaryRowsToCsv",
            }
      }
      emptyMessage={t(
        "pleaseSelectABeneficiaryForExport",
        "Please select a beneficiary for export",
      )}
      errorMessage={t(
        "couldNotExportTheBeneficiariesPleaseTry",
        "Could not export the beneficiaries. Please try again.",
      )}
    />
  );
}

/** Actions that are shown next to the filters. They need a selection. */
export function BeneficiariesPrimaryActions(
  props: Omit<IBeneficiariesActionsProps, "currencyName">,
) {
  const { t } = useTranslation();
  const {
    baseId,
    tab,
    selectedRows,
    selectedCount,
    isSelectAll,
    tagOptions,
    serviceOptions,
    actions,
  } = props;
  const navigate = useNavigate();
  const [isLargerThan768] = useMediaQuery("(min-width: 768px)");
  const isDisabled = selectedCount === 0 || actions.actionsAreLoading;

  // Union of the tags of the selected beneficiaries. The tags of beneficiaries that are not loaded
  // are unknown, so all tags of the base are offered then.
  const currentTagOptions = useMemo(() => {
    if (!isSelectionLoaded(isSelectAll, selectedCount)) return tagOptions;
    const selectedTagIds = new Set(
      selectedRows.flatMap((row) => row.original.tags.map((t) => t.id)),
    );
    return tagOptions.filter((option) => selectedTagIds.has(option.value));
  }, [isSelectAll, selectedCount, selectedRows, tagOptions]);

  if (tab === "deactivated") return;

  return (
    <ButtonGroup>
      <Menu>
        <MenuButton
          as={IconButton}
          aria-label={t("beneficiaryActions", "Beneficiary actions")}
          icon={<SlOptions />}
          data-testid="beneficiary-actions-menu-button"
        />
        <MenuList zIndex={3}>
          <MenuItem as="div" isDisabled={selectedCount === 0}>
            <ExportButton {...props} />
          </MenuItem>
        </MenuList>
      </Menu>
      <Button
        leftIcon={<AddIcon />}
        iconSpacing={isLargerThan768 ? 2 : 0}
        aria-label={t("newPerson", "New person")}
        color="white"
        bg="blue.500"
        onClick={() => navigate(`/bases/${baseId}/beneficiaries/create`)}
        data-testid="new-person-button"
      >
        {isLargerThan768 && t("newPerson2", "New Person")}
      </Button>
      <MultiSelectActionButton
        label={t("addTags", "Add Tags")}
        icon={<BiTag />}
        testId="assign-tags-button"
        placeholder={t("typeToFindTags", "Type to find tags")}
        options={tagOptions}
        onConfirm={actions.onAssignTags}
        isDisabled={isDisabled}
      />
      <MultiSelectActionButton
        label={t("removeTags", "Remove Tags")}
        icon={<BiSolidTagX />}
        testId="remove-tags-button"
        placeholder={t("typeToFindTags", "Type to find tags")}
        options={tagOptions}
        preselectedOptions={currentTagOptions}
        key={currentTagOptions.map((option) => option.value).join(",")}
        removesDeselected
        onConfirm={actions.onUnassignTags}
        isDisabled={isDisabled}
      />
      <MultiSelectActionButton
        label={t("useServices", "Use Services")}
        icon={<RiTeamLine />}
        testId="use-services-button"
        placeholder={t("typeToFindServices", "Type to find services")}
        options={serviceOptions}
        onConfirm={actions.onRegisterServices}
        isDisabled={isDisabled}
      />
    </ButtonGroup>
  );
}

/** Actions that are shown next to the selection counter. They are only visible with a selection. */
export function BeneficiariesSecondaryActions({
  baseId,
  currencyName,
  tab,
  selectedRows,
  selectedCount,
  isSelectAll,
  actions,
}: Pick<
  IBeneficiariesActionsProps,
  "baseId" | "currencyName" | "tab" | "selectedRows" | "selectedCount" | "isSelectAll" | "actions"
>) {
  const { t } = useTranslation();
  const [isDeactivateDialogOpen, setIsDeactivateDialogOpen] = useState(false);
  const [isActivateDialogOpen, setIsActivateDialogOpen] = useState(false);
  const [isLargerThan768] = useMediaQuery("(min-width: 768px)");

  if (selectedCount === 0) return null;

  const buttonProps = (testId: string, label: string, icon: ReactElement) => ({
    variant: "outline" as const,
    bg: "white",
    "data-testid": testId,
    "aria-label": label,
    leftIcon: isLargerThan768 ? undefined : icon,
    iconSpacing: 0,
  });

  const { actionsAreLoading } = actions;
  if (tab === "deactivated") {
    return (
      <>
        <ButtonGroup
          mb={2}
          ml={{ base: 0, md: 4 }}
          flexBasis={{ base: "100%", md: "auto" }}
          spacing={2}
          size="md"
        >
          <Button
            {...buttonProps("activate-button", "Reactivate", <BiUndo />)}
            isDisabled={actionsAreLoading}
            onClick={() => setIsActivateDialogOpen(true)}
          >
            {isLargerThan768 && t("reactivate", "Reactivate")}
          </Button>
        </ButtonGroup>
        <BeneficiariesStatusDialog
          mode="activate"
          isOpen={isActivateDialogOpen}
          isLoading={actionsAreLoading}
          selectedCount={selectedCount}
          onClose={() => setIsActivateDialogOpen(false)}
          onConfirm={() => {
            setIsActivateDialogOpen(false);
            actions.onReactivate();
          }}
        />
      </>
    );
  }

  const canMerge = isSelectAll || selectedCount >= 2;
  // A family member has a family head, in contrast to family heads and individuals
  const canDetach =
    isSelectAll || selectedRows.some(({ original }) => original.familyHeadId != null);

  return (
    <ButtonGroup
      mb={2}
      ml={{ base: 0, md: 4 }}
      flexBasis={{ base: "100%", md: "auto" }}
      spacing={2}
      size="md"
    >
      <Button
        {...buttonProps("merge-button", "Merge", <RiUserAddLine />)}
        isDisabled={!canMerge || actionsAreLoading}
        onClick={actions.onMerge}
      >
        {isLargerThan768 && t("merge", "Merge")}
      </Button>
      <Button
        {...buttonProps("detach-button", "Detach", <RiUserUnfollowLine />)}
        isDisabled={!canDetach || actionsAreLoading}
        onClick={actions.onDetach}
      >
        {isLargerThan768 && t("detach", "Detach")}
      </Button>
      <Button
        {...buttonProps(
          "give-tokens-button",
          t("giveCurrencyName", "Give {{currencyName}}", { currencyName }),
          <RiCoinsLine />,
        )}
        isDisabled={actionsAreLoading}
        onClick={actions.onGiveCredit}
      >
        {isLargerThan768 && t("giveCurrencyName", "Give {{currencyName}}", { currencyName })}
      </Button>
      <Button
        {...buttonProps("deactivate-button", "Deactivate", <RiDeleteBin6Line />)}
        color="red"
        isDisabled={actionsAreLoading}
        onClick={() => setIsDeactivateDialogOpen(true)}
      >
        {isLargerThan768 && t("deactivate", "Deactivate")}
      </Button>
      <BeneficiariesStatusDialog
        mode="deactivate"
        isOpen={isDeactivateDialogOpen}
        isLoading={actionsAreLoading}
        selectedCount={selectedCount}
        onClose={() => setIsDeactivateDialogOpen(false)}
        onConfirm={() => {
          setIsDeactivateDialogOpen(false);
          actions.onDeactivate();
        }}
      />
      <GiveCreditModal
        baseId={baseId}
        currencyName={currencyName}
        recipients={actions.giveCreditRecipients ?? []}
        isOpen={actions.giveCreditRecipients !== null}
        onClose={actions.onCloseGiveCredit}
        onDone={actions.onCreditGiven}
      />
    </ButtonGroup>
  );
}
