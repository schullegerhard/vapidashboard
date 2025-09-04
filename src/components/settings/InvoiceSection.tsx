import { useState } from 'react';
import { Download, FileText, Calendar, DollarSign, Phone, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useVapiCallAnalysis } from '@/hooks/useVapiCallAnalysis';
import { useVapiAssistants } from '@/services/useVapiData';
import { useProfile } from '@/hooks/useProfile';
import { formatCurrency, formatDate } from '@/components/dashboard/callLogs/components/utils';

export const InvoiceSection = () => {
  const [selectedAssistant, setSelectedAssistant] = useState<string>('all');
  const [timePeriod, setTimePeriod] = useState<number>(30);
  const { data: profile } = useProfile();
  const { data: assistants } = useVapiAssistants();
  
  const analysisParams = selectedAssistant === 'all' 
    ? { timePeriod } 
    : { assistantId: selectedAssistant, timePeriod };
    
  const { data: callAnalysis, isLoading } = useVapiCallAnalysis(analysisParams);

  const generateInvoiceData = () => {
    if (!callAnalysis || !profile) return null;

    const invoiceDate = new Date();
    const periodStart = new Date();
    periodStart.setDate(periodStart.getDate() - timePeriod);

    return {
      invoiceNumber: `INV-${invoiceDate.getFullYear()}${(invoiceDate.getMonth() + 1).toString().padStart(2, '0')}${invoiceDate.getDate().toString().padStart(2, '0')}-${profile.id?.slice(-6)}`,
      issueDate: invoiceDate,
      periodStart,
      periodEnd: invoiceDate,
      customerName: profile.full_name || 'Unknown User',
      customerEmail: profile.email || '',
      totalCalls: callAnalysis.totalCalls,
      successfulCalls: callAnalysis.totalCalls - callAnalysis.unsuccessfulCalls.length,
      unsuccessfulCalls: callAnalysis.unsuccessfulCalls.length,
      totalCost: callAnalysis.totalCost,
      costBreakdown: callAnalysis.costBreakdown,
      assistantMetrics: callAnalysis.assistantDurations,
      callEndReasons: callAnalysis.callEndReasons,
    };
  };

  const downloadInvoice = () => {
    const invoiceData = generateInvoiceData();
    if (!invoiceData) return;

    const invoiceHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice ${invoiceData.invoiceNumber}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
          .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #eee; padding-bottom: 20px; }
          .company-name { font-size: 24px; font-weight: bold; color: #2563eb; }
          .invoice-title { font-size: 32px; font-weight: bold; margin: 20px 0; }
          .invoice-details { display: flex; justify-content: space-between; margin-bottom: 40px; }
          .section { margin-bottom: 30px; }
          .section-title { font-size: 18px; font-weight: bold; margin-bottom: 15px; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
          .metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-bottom: 30px; }
          .metric-card { background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #2563eb; }
          .metric-value { font-size: 24px; font-weight: bold; color: #2563eb; }
          .metric-label { font-size: 14px; color: #666; margin-top: 5px; }
          .cost-breakdown { background: #fff; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; }
          .cost-item { display: flex; justify-content: space-between; padding: 12px 20px; border-bottom: 1px solid #eee; }
          .cost-item:last-child { border-bottom: none; background: #f8f9fa; font-weight: bold; }
          .assistant-stats { margin-top: 20px; }
          .assistant-item { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
          .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="company-name">Vapi Analytics</div>
          <div class="invoice-title">USAGE INVOICE</div>
        </div>
        
        <div class="invoice-details">
          <div>
            <strong>Invoice #:</strong> ${invoiceData.invoiceNumber}<br>
            <strong>Issue Date:</strong> ${formatDate(invoiceData.issueDate.toISOString())}<br>
            <strong>Period:</strong> ${formatDate(invoiceData.periodStart.toISOString())} - ${formatDate(invoiceData.periodEnd.toISOString())} (${timePeriod} days)
          </div>
          <div style="text-align: right;">
            <strong>Customer:</strong> ${invoiceData.customerName}<br>
            <strong>Email:</strong> ${invoiceData.customerEmail}<br>
            <strong>Assistant:</strong> ${selectedAssistant === 'all' ? 'All Assistants' : assistants?.find(a => a.id === selectedAssistant)?.name || 'Unknown'}
          </div>
        </div>

        <div class="section">
          <div class="section-title">Usage Summary</div>
          <div class="metrics-grid">
            <div class="metric-card">
              <div class="metric-value">${invoiceData.totalCalls}</div>
              <div class="metric-label">Total Calls</div>
            </div>
            <div class="metric-card">
              <div class="metric-value">${invoiceData.successfulCalls}</div>
              <div class="metric-label">Successful Calls</div>
            </div>
            <div class="metric-card">
              <div class="metric-value">${invoiceData.unsuccessfulCalls}</div>
              <div class="metric-label">Unsuccessful Calls</div>
            </div>
            <div class="metric-card">
              <div class="metric-value">${formatCurrency(invoiceData.totalCost)}</div>
              <div class="metric-label">Total Cost</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Cost Breakdown</div>
          <div class="cost-breakdown">
            ${invoiceData.costBreakdown.map(component => `
              <div class="cost-item">
                <span>${component.component.toUpperCase()}</span>
                <span>${formatCurrency(component.cost)}</span>
              </div>
            `).join('')}
            <div class="cost-item">
              <span>TOTAL</span>
              <span>${formatCurrency(invoiceData.totalCost)}</span>
            </div>
          </div>
        </div>

        ${invoiceData.assistantMetrics.length > 0 ? `
        <div class="section">
          <div class="section-title">Assistant Performance</div>
          <div class="assistant-stats">
            ${invoiceData.assistantMetrics.map(assistant => `
              <div class="assistant-item">
                <span>${assistant.assistantName}</span>
                <span>${assistant.totalCalls} calls, ${assistant.averageDuration.toFixed(1)}s avg</span>
              </div>
            `).join('')}
          </div>
        </div>
        ` : ''}

        <div class="footer">
          Generated on ${formatDate(new Date().toISOString())} | Vapi Analytics Dashboard
        </div>
      </body>
      </html>
    `;

    const blob = new Blob([invoiceHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${invoiceData.invoiceNumber}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const invoiceData = generateInvoiceData();

  return (
    <div className="h-full flex flex-col">
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-3 mb-2">
          <FileText className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Invoice Generator</h1>
        </div>
        <p className="text-muted-foreground">
          Generate and download usage invoices for the selected time period
        </p>
      </div>

      <ScrollArea className="flex-1 p-6">
        <div className="space-y-6 max-w-4xl">
          {/* Assistant Filter */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Phone className="h-5 w-5" />
                Filters
              </CardTitle>
              <CardDescription>
                Select time period and assistant to generate specific invoices
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                {/* Time Period Selector */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Time Period</label>
                  <Select value={timePeriod.toString()} onValueChange={(value) => setTimePeriod(parseInt(value))}>
                    <SelectTrigger className="w-full bg-background border-border z-50">
                      <SelectValue placeholder="Select time period" />
                    </SelectTrigger>
                    <SelectContent className="bg-background border-border shadow-lg z-50">
                      <SelectItem value="7">Last 7 days</SelectItem>
                      <SelectItem value="30">Last 30 days</SelectItem>
                      <SelectItem value="90">Last 90 days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Assistant Selector */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Assistant</label>
                  <Select value={selectedAssistant} onValueChange={setSelectedAssistant}>
                    <SelectTrigger className="w-full bg-background border-border z-40">
                      <SelectValue placeholder="Select assistant" />
                    </SelectTrigger>
                    <SelectContent className="bg-background border-border shadow-lg z-40">
                      <SelectItem value="all">All Assistants</SelectItem>
                      {assistants?.map((assistant) => (
                        <SelectItem key={assistant.id} value={assistant.id}>
                          {assistant.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Invoice Preview */}
          {invoiceData && !isLoading && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Invoice Preview
                    </CardTitle>
                    <CardDescription>
                      Usage summary for the last {timePeriod} days
                    </CardDescription>
                  </div>
                  <Button onClick={downloadInvoice} className="gap-2">
                    <Download className="h-4 w-4" />
                    Download Invoice
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Invoice Header */}
                <div className="grid grid-cols-2 gap-6 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <h3 className="font-semibold mb-2">Invoice Details</h3>
                    <p className="text-sm text-muted-foreground">
                      Invoice #: {invoiceData.invoiceNumber}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Issue Date: {formatDate(invoiceData.issueDate.toISOString())}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Period: {formatDate(invoiceData.periodStart.toISOString())} - {formatDate(invoiceData.periodEnd.toISOString())} ({timePeriod} days)
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Customer</h3>
                    <p className="text-sm text-muted-foreground">{invoiceData.customerName}</p>
                    <p className="text-sm text-muted-foreground">{invoiceData.customerEmail}</p>
                  </div>
                </div>

                {/* Usage Metrics */}
                <div>
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Usage Summary
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-primary">{invoiceData.totalCalls}</div>
                      <div className="text-sm text-muted-foreground">Total Calls</div>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-green-600 flex items-center justify-center gap-1">
                        <CheckCircle className="h-4 w-4" />
                        {invoiceData.successfulCalls}
                      </div>
                      <div className="text-sm text-muted-foreground">Successful</div>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-red-600 flex items-center justify-center gap-1">
                        <XCircle className="h-4 w-4" />
                        {invoiceData.unsuccessfulCalls}
                      </div>
                      <div className="text-sm text-muted-foreground">Unsuccessful</div>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-primary flex items-center justify-center gap-1">
                        <DollarSign className="h-4 w-4" />
                        {formatCurrency(invoiceData.totalCost)}
                      </div>
                      <div className="text-sm text-muted-foreground">Total Cost</div>
                    </div>
                  </div>
                </div>

                {/* Cost Breakdown */}
                <div>
                  <h3 className="font-semibold mb-4">Cost Breakdown</h3>
                  <div className="space-y-2">
                    {invoiceData.costBreakdown.map((component, index) => (
                      <div key={index} className="flex justify-between items-center p-3 bg-muted/30 rounded">
                        <span className="font-medium">{component.component.toUpperCase()}</span>
                        <Badge variant="secondary">{formatCurrency(component.cost)}</Badge>
                      </div>
                    ))}
                    <Separator />
                    <div className="flex justify-between items-center p-3 bg-primary/10 rounded font-semibold">
                      <span>TOTAL</span>
                      <Badge className="bg-primary text-primary-foreground">
                        {formatCurrency(invoiceData.totalCost)}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Assistant Performance */}
                {invoiceData.assistantMetrics.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-4">Assistant Performance</h3>
                    <div className="space-y-3">
                      {invoiceData.assistantMetrics.map((assistant, index) => (
                        <div key={index} className="flex justify-between items-center p-3 bg-muted/30 rounded">
                          <div>
                            <span className="font-medium">{assistant.assistantName}</span>
                            <div className="text-sm text-muted-foreground">
                              {assistant.totalCalls} calls • {assistant.averageDuration.toFixed(1)}s average duration
                            </div>
                          </div>
                          <Badge variant="outline">
                            {assistant.totalMinutes.toFixed(1)}min total
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {isLoading && (
            <Card>
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading invoice data...</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};