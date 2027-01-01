import { Alert, AlertIcon, Button, Container } from "@chakra-ui/react";
import { useHandleLogout } from "hooks/hooks";
import { useTranslation } from "react-i18next";

interface ErrorViewProps {
  error: string | undefined;
}

function ErrorView({ error }: ErrorViewProps) {
  const { t } = useTranslation();
  const { handleLogout } = useHandleLogout();
  console.error(error);
  return (
    <Container mt={4} maxW="md">
      <Alert status="error">
        <AlertIcon />
        {error}
      </Alert>
      <Button mt={4} onClick={handleLogout}>
        {t("logout", "Logout")}
      </Button>
    </Container>
  );
}

export default ErrorView;
