import { useTheme } from '@mui/material/styles';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import { LineChart } from '@mui/x-charts/LineChart';

function AreaGradient({ color, id }: { color: string; id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stopColor={color} stopOpacity={0.5} />
        <stop offset="100%" stopColor={color} stopOpacity={0} />
      </linearGradient>
    </defs>
  );
}

function getDaysInMonth(month: number, year: number) {
  const date = new Date(year, month, 0);
  const monthName = date.toLocaleDateString('en-US', {
    month: 'short',
  });
  const daysInMonth = date.getDate();
  const days = [];
  let i = 1;
  while (days.length < daysInMonth) {
    days.push(`${monthName} ${i}`);
    i += 1;
  }
  return days;
}

interface SessionsChartProps {
  data?: {
    total: number;
    trend: string;
    dailyData: Array<{
      date: string;
      direct: number;
      referral: number;
      organic: number;
    }>;
  };
}

export default function SessionsChart({ data: chartData }: SessionsChartProps = {}) {
  const theme = useTheme();
  
  const totalSessions = chartData?.total || 0;
  const trend = chartData?.trend || '+0%';
  const dailyData = chartData?.dailyData || [];
  
  const days = dailyData.length > 0 ? dailyData.map(d => d.date.split('-')[2]) : getDaysInMonth(4, 2024);

  const colorPalette = [
    theme.palette.primary.light,
    theme.palette.primary.main,
    theme.palette.primary.dark,
  ];

  return (
    <Card variant="outlined" sx={{ width: '100%' }}>
      <CardContent>
        <Typography component="h2" variant="subtitle2" gutterBottom fontWeight={700}>
          Publication Activity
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
              {totalSessions.toLocaleString()}
            </Typography>
            <Chip 
              size="small" 
              color={trend.startsWith('+') ? 'success' : 'error'} 
              label={trend} 
              sx={{ fontWeight: 700, borderRadius: 1 }}
            />
          </Stack>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            New publications for the last 7 days
          </Typography>
        </Stack>
        <LineChart
          colors={colorPalette}
          xAxis={[
            {
              scaleType: 'point',
              data: days,
              height: 24,
            },
          ]}
          yAxis={[{ width: 30 }]}
          series={[
            {
              id: 'direct',
              label: 'Posts',
              showMark: true,
              curve: 'monotoneX',
              area: true,
              data: dailyData.length > 0 ? dailyData.map(d => d.direct) : [0, 0, 0, 0, 0, 0, 0],
            }
          ]}
          height={250}
          margin={{ left: 30, right: 20, top: 20, bottom: 20 }}
          grid={{ horizontal: true }}
          sx={{
            '& .MuiAreaElement-series-direct': {
              fill: "url('#direct')",
            },
          }}
          hideLegend
        >
          <AreaGradient color={theme.palette.primary.main} id="direct" />
        </LineChart>
      </CardContent>
    </Card>
  );
}
