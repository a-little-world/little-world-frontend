import {
  Card,
  CardContent,
  CardHeader,
  CardSizes,
  Text,
} from '@a-little-world/little-world-design-system';
import styled, { useTheme } from 'styled-components';

const StyledText = styled(Text)`
  span {
    display: flex;
    flex-direction: column;
  }

  a {
    width: 100%;
    margin: 0 auto;
  }
`;
interface SurveyAfterSubmitProps {
  title: string;
  text: string;
}

const SurveyAfterSubmit = ({ title, text }: SurveyAfterSubmitProps) => {
  const theme = useTheme();

  return (
    <Card width={CardSizes.Large}>
      {!!title && (
        <CardHeader textColor={theme.color.text.title}>{title}</CardHeader>
      )}
      {!!text && (
        <CardContent>
          <StyledText>{text}</StyledText>
        </CardContent>
      )}
    </Card>
  );
};

export default SurveyAfterSubmit;
