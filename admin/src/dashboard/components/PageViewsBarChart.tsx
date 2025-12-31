import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import { BarChart } from '@mui/x-charts/BarChart';
import { useTheme } from '@mui/material/styles';

interface PageViewsData {
  month: string;
  views: number;
  downloads: number;
  conversions: number;
}

interface PageViewsBarChartProps {
  data?: {
    total: string;
    trend: string;
    monthlyData: PageViewsData[];
  };
}

export default function PageViewsBarChart({ data: chartData }: PageViewsBarChartProps = {}) {
  const theme = useTheme();
  const colorPalette = [
    (theme.vars || theme).palette.primary.dark,
    (theme.vars || theme).palette.primary.main,
    (theme.vars || theme).palette.primary.light,
  ];

  const totalPageViews = chartData?.total || '0';
  const trend = chartData?.trend || '+0%';
  const monthlyData = chartData?.monthlyData || [];

  return (
    <Card variant="outlined" sx={{ width: '100%' }}>
      <CardContent>
        <Typography component="h2" variant="subtitle2" gutterBottom fontWeight={700}>
          User Engagement
        </Typography>
        <Stack sx={{ justifyContent: 'space-between' }}>
          <Stack
            direction="row"
            sx={{
              alignContent: { xs: 'center', sm: 'flex-start' },
              alignItems: 'center',
              gap: 1,
            }}
          >
            <Typography variant="h4" component="p" fontWeight={800}>
              {totalPageViews}
            </Typography>
            <Chip 
              size="small" 
              color={trend.startsWith('+') ? 'success' : 'error'} 
              label={trend} 
              sx={{ fontWeight: 700, borderRadius: 1 }}
            />
          </Stack>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            User growth and activity for the last 7 days
          </Typography>
        </Stack>
        <BarChart
          borderRadius={8}
          colors={colorPalette}
          xAxis={[
            {
              scaleType: 'band',
              categoryGapRatio: 0.5,
              data: monthlyData.length > 0 ? monthlyData.map(d => d.month) : ['-', '-', '-', '-', '-', '-'],
              height: 24,
            },
          ]}
          yAxis={[{ width: 30 }]}
          series={[
            {
              id: 'page-views',
              label: 'Engagement',
              data: monthlyData.length > 0 ? monthlyData.map(d => d.views) : [0, 0, 0, 0, 0, 0],
              stack: 'A',
            }
          ]}
          height={250}
          margin={{ left: 30, right: 10, top: 20, bottom: 20 }}
          grid={{ horizontal: true }}
          hideLegend
        />
      </CardContent>
    </Card>
  );
}
