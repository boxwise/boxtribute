import { Box } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import i18next from "../../utils/i18n";

interface IErrorCardProps {
  error: string;
}

export const predefinedErrors = {
  get noData() {
    return i18next.t(
      "dataIsUndefinedButNoErrorReturned",
      "Data is undefined but no error returned",
    );
  },
};

export default function ErrorCard({ error }: IErrorCardProps) {
  const { t } = useTranslation();
  return (
    <Box>
      <p>
        {t("anUnexpectedErrorHappenedError", "An unexpected error happened: {{error}}", { error })}
      </p>
    </Box>
  );
}
