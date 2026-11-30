import { useMemo, useState } from "react";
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
import { Column, Row } from "react-table";
import { BiSolidTagX, BiTag, BiUndo } from "react-icons/bi";
import { RiTeamLine } from "react-icons/ri";
import { SlOptions } from "react-icons/sl";
import { IDropdownOption } from "components/Form/SelectField";
import GenericExportToCsvButton from "components/ExportToCsvButton";
import { PAGE_SIZE } from "views/Boxes/boxesViewUrlState";
import { EXPORT_BENEFICIARY_ROWS_TO_CSV_QUERY } from "../BeneficiariesView";
import { BeneficiariesTab } from "../beneficiariesViewUrlState";
import { useBeneficiariesActions } from "../hooks/useBeneficiariesActions";
import { BeneficiaryRow } from "./types";
import { FilterBeneficiaryInput, formatAge } from "./transformers";
import MultiSelectActionButton from "./MultiSelectActionButton";
import BeneficiariesStatusDialog from "./BeneficiariesStatusDialog";

type IActions = ReturnType<typeof useBeneficiariesActions>;

interface IBeneficiariesActionsProps {
  baseId: string;
  tab: BeneficiariesTab;
  /** Rows selected on the current page. With select-all, these are all rows of the page. */
  selectedRows: Row<BeneficiaryRow>[];
  /** Number of selected beneficiaries. With select-all, this is the total of the tab. */
  selectedCount: number;
  isSelectAll: boolean;
  filters: FilterBeneficiaryInput;
  columns: Column<BeneficiaryRow>[];
  tagOptions: IDropdownOption[];
  serviceOptions: IDropdownOption[];
  actions: IActions;
}

/** Whether all selected beneficiaries are on the current page */
const isSelectionLoaded = (isSelectAll: boolean, selectedCount: number) =>
  !isSelectAll || selectedCount <= PAGE_SIZE;

const exportValue = (row: BeneficiaryRow, id: string) => {
  switch (id) {
    case "tags":
      return row.tags.map((tag) => tag.name).join(", ");
    case "age":
      return formatAge(row.age);
    case "lastActiveOn":
    case "createdOn":
    case "customDateField": {
      const date = row[id];
      return date ? date.toISOString().slice(0, 10) : "";
    }
    default:
      return row[id as keyof BeneficiaryRow] ?? "";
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
  const filename = `Beneficiaries_${new Date().toJSON().slice(0, 10)}_${new Date().valueOf()}`;
  const exportedColumns = useMemo(
    () => columns.map((column) => ({ label: String(column.Header), key: String(column.id) })),
    [columns],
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
      emptyMessage="Please select a beneficiary for export"
      errorMessage="Could not export the beneficiaries. Please try again."
    />
  );
}

/** Actions that are shown next to the filters. They need a selection. */
export function BeneficiariesPrimaryActions(props: IBeneficiariesActionsProps) {
  const { tab, selectedRows, selectedCount, isSelectAll, tagOptions, serviceOptions, actions } =
    props;
  const [isLargerThan768] = useMediaQuery("(min-width: 768px)");
  const [isActivateDialogOpen, setIsActivateDialogOpen] = useState(false);
  const isDisabled = selectedCount === 0 || actions.actionsAreLoading;

  // Tags of the selected beneficiaries. The tags of the beneficiaries that are not loaded are unknown.
  const tagsToRemoveOptions = useMemo(() => {
    if (!isSelectionLoaded(isSelectAll, selectedCount)) return tagOptions;
    const selectedTagIds = new Set(
      selectedRows.flatMap((row) => row.original.tags.map((t) => t.id)),
    );
    return tagOptions.filter((option) => selectedTagIds.has(option.value));
  }, [isSelectAll, selectedCount, selectedRows, tagOptions]);

  if (tab === "deactivated") {
    return (
      <>
        <Button
          leftIcon={<BiUndo />}
          iconSpacing={isLargerThan768 ? 2 : 0}
          aria-label="Activate"
          isDisabled={isDisabled}
          onClick={() => setIsActivateDialogOpen(true)}
          data-testid="activate-button"
        >
          {isLargerThan768 && "Activate"}
        </Button>
        <BeneficiariesStatusDialog
          mode="activate"
          isOpen={isActivateDialogOpen}
          isLoading={actions.actionsAreLoading}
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

  return (
    <ButtonGroup>
      <Menu>
        <MenuButton
          as={IconButton}
          aria-label="Beneficiary actions"
          icon={<SlOptions />}
          data-testid="beneficiary-actions-menu-button"
        />
        <MenuList zIndex={3}>
          <MenuItem as="div">
            <ExportButton {...props} />
          </MenuItem>
        </MenuList>
      </Menu>
      <MultiSelectActionButton
        label="Add Tags"
        icon={<BiTag />}
        testId="assign-tags-button"
        placeholder="Type to find tags"
        options={tagOptions}
        onConfirm={actions.onAssignTags}
        isDisabled={isDisabled}
      />
      <MultiSelectActionButton
        label="Remove Tags"
        icon={<BiSolidTagX />}
        testId="remove-tags-button"
        placeholder="Type to find tags"
        options={tagsToRemoveOptions}
        onConfirm={actions.onUnassignTags}
        isDisabled={isDisabled}
      />
      <MultiSelectActionButton
        label="Use Services"
        icon={<RiTeamLine />}
        testId="use-services-button"
        placeholder="Type to find services"
        options={serviceOptions}
        onConfirm={actions.onRegisterServices}
        isDisabled={isDisabled}
      />
    </ButtonGroup>
  );
}

/** Actions that are shown next to the selection counter. They are only visible with a selection. */
export function BeneficiariesSecondaryActions({
  tab,
  selectedRows,
  selectedCount,
  isSelectAll,
  actions,
}: Pick<
  IBeneficiariesActionsProps,
  "tab" | "selectedRows" | "selectedCount" | "isSelectAll" | "actions"
>) {
  const [isDeactivateDialogOpen, setIsDeactivateDialogOpen] = useState(false);

  if (tab !== "active" || selectedCount === 0) return null;

  const { actionsAreLoading } = actions;
  const canMerge = isSelectAll || selectedCount >= 2;
  // A family member has a family head, in contrast to family heads and individuals
  const canDetach =
    isSelectAll || selectedRows.some(({ original }) => original.familyHeadId != null);

  return (
    <ButtonGroup ml={4} mb={2} spacing={2} size="sm">
      <Button
        variant="outline"
        bg="white"
        isDisabled={!canMerge || actionsAreLoading}
        onClick={actions.onMerge}
        data-testid="merge-button"
      >
        Merge
      </Button>
      <Button
        variant="outline"
        bg="white"
        isDisabled={!canDetach || actionsAreLoading}
        onClick={actions.onDetach}
        data-testid="detach-button"
      >
        Detach
      </Button>
      <Button
        variant="outline"
        bg="white"
        isDisabled={actionsAreLoading}
        onClick={actions.onGiveTokens}
        data-testid="give-tokens-button"
      >
        Give Tokens
      </Button>
      <Button
        variant="outline"
        bg="white"
        color="red"
        isDisabled={actionsAreLoading}
        onClick={() => setIsDeactivateDialogOpen(true)}
        data-testid="deactivate-button"
      >
        Deactivate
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
    </ButtonGroup>
  );
}
