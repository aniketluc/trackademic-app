import * as React from 'react';
import { PieChart } from '@mui/x-charts/PieChart';
import { useDrawingArea } from '@mui/x-charts/hooks';
import { styled, useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

interface ChartUserByCountryProps {
  data?: Array<{
    type: string;
    count: number;
  }>;
}

interface StyledTextProps {
  variant: 'primary' | 'secondary';
}

const StyledText = styled('text', {
  shouldForwardProp: (prop) => prop !== 'variant',
})<StyledTextProps>(({ theme }) => ({
  textAnchor: 'middle',
  dominantBaseline: 'central',
  fill: (theme.vars || theme).palette.text.secondary,
  variants: [
    {
      props: {
        variant: 'primary',
      },
      style: {
        fontSize: theme.typography.h5.fontSize,
      },
    },
    {
      props: ({ variant }) => variant !== 'primary',
      style: {
        fontSize: theme.typography.body2.fontSize,
      },
    },
    {
      props: {
        variant: 'primary',
      },
      style: {
        fontWeight: theme.typography.h5.fontWeight,
      },
    },
    {
      props: ({ variant }) => variant !== 'primary',
      style: {
        fontWeight: theme.typography.body2.fontWeight,
      },
    },
  ],
}));

interface PieCenterLabelProps {
  primaryText: string;
  secondaryText: string;
}

function PieCenterLabel({ primaryText, secondaryText }: PieCenterLabelProps) {
  const { width, height, left, top } = useDrawingArea();
  const primaryY = top + height / 2 - 10;
  const secondaryY = primaryY + 24;

  return (
    <React.Fragment>
      <StyledText variant="primary" x={left + width / 2} y={primaryY}>
        {primaryText}
      </StyledText>
      <StyledText variant="secondary" x={left + width / 2} y={secondaryY}>
        {secondaryText}
      </StyledText>
    </React.Fragment>
  );
}

export default function ChartUserByCountry({ data: typeData }: ChartUserByCountryProps = {}) {
  const countryData = typeData || [
    { type: 'Research', count: 0 },
    { type: 'Publication', count: 0 },
  ];
  const totalPosts = countryData.reduce((sum, c) => sum + c.count, 0);
  
  const data = countryData.map(c => ({
    label: c.type,
    value: c.count
  }));
  
  const theme = useTheme();
  const colors = [
    theme.palette.primary.main,
    theme.palette.secondary.main,
    theme.palette.info.main,
    theme.palette.warning.main,
    theme.palette.error.main,
  ];
  
  const categories = countryData.map((cat, index) => {
    const percentage = totalPosts > 0 ? Math.round((cat.count / totalPosts) * 100) : 0;
    return {
      name: cat.type,
      value: percentage,
      color: colors[index] || colors[colors.length - 1],
    };
  });

  return (
    <Card
      variant="outlined"
      sx={{ display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1, height: '100%' }}
    >
      <CardContent>
        <Typography component="h2" variant="subtitle2" fontWeight={700}>
          Content Distribution
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <PieChart
            colors={colors}
            margin={{
              left: 20,
              right: 20,
              top: 20,
              bottom: 20,
            }}
            series={[
              {
                data,
                innerRadius: 70,
                outerRadius: 90,
                paddingAngle: 2,
                cornerRadius: 4,
                highlightScope: { fade: 'global', highlight: 'item' },
              },
            ]}
            height={220}
            width={220}
            hideLegend
          >
            <PieCenterLabel primaryText={totalPosts.toLocaleString()} secondaryText="Posts" />
          </PieChart>
        </Box>
        <Stack spacing={2} sx={{ mt: 2 }}>
            {categories.map((cat, index) => (
            <Stack
                key={index}
                sx={{ gap: 0.5 }}
            >
                <Stack
                    direction="row"
                    sx={{
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                >
                    <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'capitalize' }}>
                        {cat.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                        {cat.value}%
                    </Typography>
                </Stack>
                <LinearProgress
                    variant="determinate"
                    value={cat.value}
                    sx={{
                        height: 6,
                        borderRadius: 3,
                        [`& .${linearProgressClasses.bar}`]: {
                            backgroundColor: cat.color,
                            borderRadius: 3,
                        },
                    }}
                />
            </Stack>
            ))}
        </Stack>
      </CardContent>
    </Card>
  );
}
