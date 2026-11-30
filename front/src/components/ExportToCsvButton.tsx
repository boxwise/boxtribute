import { ReactNode, useRef } from "react";
import { CSVLink } from "react-csv";
import { Button, MenuItem } from "@chakra-ui/react";
import { DocumentNode, useApolloClient } from "@apollo/client";
import { RiFileDownloadLine } from "react-icons/ri";
import { useNotification } from "hooks/useNotification";

export interface IServerSideCsvExport {
  query: DocumentNode;
  variables: Record<string, unknown>;
  /** Name of the query field that contains the base64-encoded CSV */
  field: string;
}

interface IExportToCsvButtonProps {
  /** Rows that are exported by the browser */
  data: object[];
  headers: { label: string; key: string }[];
  filename: string;
  /** If set, the CSV is created by the backend instead of by the browser from `data` */
  serverSideExport?: IServerSideCsvExport;
  /** Message shown when the button is clicked while there is nothing to export */
  emptyMessage: string;
  errorMessage: string;
  isDisabled?: boolean;
  children?: ReactNode;
  /** Render the export control as a menu item for keyboard-accessible menu actions. */
  asMenuItem?: boolean;
}

const decodeBase64Utf8 = (encoded: string) => {
  const binary = atob(encoded);
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
};

function ExportToCsvButton({
  data,
  headers,
  filename,
  serverSideExport,
  emptyMessage,
  errorMessage,
  isDisabled = false,
  children = "Export CSV",
  asMenuItem = false,
}: IExportToCsvButtonProps) {
  const { createToast } = useNotification();
  const client = useApolloClient();
  const csvLinkRef = useRef<HTMLAnchorElement>(null);

  const exportOnServer = async ({ query, variables, field }: IServerSideCsvExport) => {
    try {
      const { data: result } = await client.query({
        query,
        variables,
        fetchPolicy: "no-cache",
      });
      const encodedCsv = result?.[field];
      if (!encodedCsv) {
        throw new Error("No CSV data received");
      }
      const url = URL.createObjectURL(
        new Blob([decodeBase64Utf8(encodedCsv)], { type: "text/csv;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `${filename}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      createToast({ type: "error", message: errorMessage });
    }
  };

  const checkBeforeExport = () => {
    if (isDisabled) return false;
    if (serverSideExport) {
      exportOnServer(serverSideExport);
      // Prevents the download of the rows of the current page
      return false;
    }
    if (data.length === 0) {
      createToast({ type: "warning", message: emptyMessage });
      return false;
    }
    return true;
  };

  const props = {
    "data-testid": "export-button",
    isDisabled,
    iconSpacing: 2,
  };

  if (asMenuItem) {
    return (
      <>
        <MenuItem
          {...props}
          icon={<RiFileDownloadLine />}
          onClick={() => {
            if (checkBeforeExport()) csvLinkRef.current?.click();
          }}
        >
          {children}
        </MenuItem>
        {!isDisabled && (
          <CSVLink
            ref={csvLinkRef}
            style={{ display: "none" }}
            data={data}
            filename={filename}
            headers={headers}
          />
        )}
      </>
    );
  }

  return (
    <Button
      {...props}
      variant="ghost"
      padding={1}
      leftIcon={<RiFileDownloadLine />}
      onClick={checkBeforeExport}
    >
      {isDisabled ? (
        <span>{children}</span>
      ) : (
        <CSVLink onClick={checkBeforeExport} data={data} filename={filename} headers={headers}>
          {children}
        </CSVLink>
      )}
    </Button>
  );
}

export default ExportToCsvButton;
