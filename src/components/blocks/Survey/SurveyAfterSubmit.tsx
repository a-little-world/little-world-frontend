import {
  Button,
  ButtonSizes,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardSizes,
  Text,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import { useTheme } from 'styled-components';

interface SurveyAfterSubmitProps {
  title: string;
  text: string;
  onClose: () => void;
}

const SurveyAfterSubmit = ({ title, text, onClose }: SurveyAfterSubmitProps) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Card width={CardSizes.Medium}>
      {!!title && (
        <CardHeader textColor={theme.color.text.title}>{title}</CardHeader>
      )}
      {!!text && (
        <CardContent>
          <Text>{text}</Text>
        </CardContent>
      )}
      <CardFooter align="center">
        <Button type="button" size={ButtonSizes.Stretch} onClick={onClose}>
          {t('survey.after_submit.close')}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default SurveyAfterSubmit;
