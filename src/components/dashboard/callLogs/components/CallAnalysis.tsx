import React from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  BarChart3, 
  CheckCircle, 
  XCircle, 
  TrendingUp, 
  Clock, 
  Brain, 
  MessageSquare, 
  AlertTriangle,
  Lightbulb,
  PieChart,
  Tag
} from 'lucide-react';
import { VapiCall } from '@/types/vapi';
import { formatDuration } from './utils';

interface CallAnalysisProps {
  call: VapiCall;
  isLight?: boolean;
}

const CallAnalysis: React.FC<CallAnalysisProps> = ({ call, isLight = false }) => {
  const hasAnalysisData = call.summary || call.artifact?.structuredData || call.artifact?.successEvaluation;

  // Extract sentiment from structured data if available
  const getSentiment = () => {
    if (!call.artifact?.structuredData) return null;
    
    try {
      const data = call.artifact.structuredData;
      // Look for sentiment in common fields
      if (typeof data === 'object') {
        const sentiment = 
          data.sentiment || 
          data.customerSentiment || 
          (data.analysis && data.analysis.sentiment) ||
          (data.metrics && data.metrics.sentiment);
          
        if (sentiment) return sentiment;
      }
    } catch (e) {
      return null;
    }
    return null;
  };
  
  // Extract key metrics or insights from structured data
  const getKeyMetrics = () => {
    if (!call.artifact?.structuredData) return [];
    
    try {
      const data = call.artifact.structuredData;
      const metrics = [];
      
      // Common fields to extract from structured data
      const fieldsToExtract = [
        'satisfaction', 'intent', 'outcome', 'nextSteps', 
        'priority', 'category', 'topic', 'resolution'
      ];
      
      if (typeof data === 'object') {
        // Extract direct fields
        for (const field of fieldsToExtract) {
          if (data[field] && typeof data[field] !== 'object') {
            metrics.push({
              name: field.charAt(0).toUpperCase() + field.slice(1),
              value: data[field]
            });
          }
        }
        
        // Look in nested objects
        if (data.metrics && typeof data.metrics === 'object') {
          for (const [key, value] of Object.entries(data.metrics)) {
            if (typeof value !== 'object') {
              metrics.push({
                name: key.charAt(0).toUpperCase() + key.slice(1),
                value: value
              });
            }
          }
        }
        
        if (data.analysis && typeof data.analysis === 'object') {
          for (const [key, value] of Object.entries(data.analysis)) {
            if (typeof value !== 'object' && !metrics.some(m => m.name.toLowerCase() === key.toLowerCase())) {
              metrics.push({
                name: key.charAt(0).toUpperCase() + key.slice(1),
                value: value
              });
            }
          }
        }
      }
      
      return metrics.slice(0, 6); // Limit to top 6 metrics
    } catch (e) {
      return [];
    }
  };
  
  // Extract tags or categories from structured data
  const getTags = () => {
    if (!call.artifact?.structuredData) return [];
    
    try {
      const data = call.artifact.structuredData;
      let tags = [];
      
      if (typeof data === 'object') {
        // Look for tags/categories in common fields
        if (Array.isArray(data.tags)) {
          tags = [...tags, ...data.tags];
        }
        
        if (Array.isArray(data.categories)) {
          tags = [...tags, ...data.categories];
        }
        
        if (Array.isArray(data.keywords)) {
          tags = [...tags, ...data.keywords];
        }
        
        if (data.analysis && Array.isArray(data.analysis.tags)) {
          tags = [...tags, ...data.analysis.tags];
        }
      }
      
      return tags.slice(0, 8); // Limit to top 8 tags
    } catch (e) {
      return [];
    }
  };

  const sentiment = getSentiment();
  const keyMetrics = getKeyMetrics();
  const tags = getTags();

  if (!hasAnalysisData) {
    return (
      <div className={`${isLight ? 'bg-gray-100' : 'bg-gray-800'} rounded-lg p-4`}>
        <div className="text-center py-8">
          <BarChart3 className={`h-12 w-12 mx-auto ${isLight ? 'text-gray-400' : 'text-gray-600'} mb-4`} />
          <h3 className={`text-lg font-medium ${isLight ? 'text-gray-900' : 'text-white'} mb-2`}>No Analysis Data</h3>
          <p className="text-gray-500">Analysis data is not available for this call.</p>
        </div>
      </div>
    );
  }

  // Get the appropriate color for sentiment
  const getSentimentColor = (sentiment: string) => {
    const s = sentiment.toLowerCase();
    if (s.includes('positive') || s.includes('good') || s.includes('satisfied')) return 'text-green-500';
    if (s.includes('negative') || s.includes('bad') || s.includes('dissatisfied')) return 'text-red-500';
    if (s.includes('neutral')) return 'text-blue-500';
    if (s.includes('mixed')) return 'text-purple-500';
    return 'text-gray-500';
  };

  return (
    <div className="space-y-4">
      {/* Analysis Overview Card */}
      <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
        <CardHeader className="pb-2">
          <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
            <Brain className="h-5 w-5 text-purple-500" />
            Analysis Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Success Status */}
            <div className={`p-4 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'}`}>
              <div className="flex items-center justify-between mb-2">
                <h4 className={`text-sm font-medium ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                  Success Status
                </h4>
                {call.artifact?.successEvaluation ? (
                  <Badge variant={call.artifact.successEvaluation.toLowerCase().includes('success') ? 'default' : 'destructive'}>
                    {call.artifact.successEvaluation}
                  </Badge>
                ) : (
                  <Badge variant={call.status === 'ended' ? 'default' : 'secondary'}>
                    {call.status}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2 mt-2">
                {call.artifact?.successEvaluation?.toLowerCase().includes('success') ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : call.artifact?.successEvaluation ? (
                  <XCircle className="h-5 w-5 text-red-500" />
                ) : call.status === 'ended' ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                )}
                <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                  {call.artifact?.successEvaluation ? 
                    (call.artifact.successEvaluation.toLowerCase().includes('success') ? 
                      'Call successfully achieved its objectives' : 
                      'Call did not fully achieve objectives') : 
                    (call.status === 'ended' ? 
                      'Call completed successfully' : 
                      'Call status: ' + call.status)}
                </p>
              </div>
            </div>

            {/* Sentiment Analysis */}
            {sentiment && (
              <div className={`p-4 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'}`}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className={`text-sm font-medium ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                    Sentiment
                  </h4>
                  <Badge variant="outline" className={getSentimentColor(sentiment)}>
                    {typeof sentiment === 'string' ? sentiment : JSON.stringify(sentiment)}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <Lightbulb className={`h-5 w-5 ${getSentimentColor(sentiment.toString())}`} />
                  <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                    {typeof sentiment === 'string' && sentiment.toLowerCase().includes('positive') ? 
                      'Positive customer experience detected' : 
                      typeof sentiment === 'string' && sentiment.toLowerCase().includes('negative') ?
                      'Negative customer experience detected' :
                      'Sentiment analysis available'}
                  </p>
                </div>
              </div>
            )}

            {/* Call Metrics */}
            <div className={`p-4 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'} ${sentiment ? 'col-span-full' : ''}`}>
              <div className="flex items-center justify-between mb-2">
                <h4 className={`text-sm font-medium ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                  Call Statistics
                </h4>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-500" />
                  <div>
                    <p className={`text-xs ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>Duration</p>
                    <p className={`text-sm font-medium ${isLight ? 'text-gray-900' : 'text-white'}`}>
                      {call.startedAt && call.endedAt ? 
                        formatDuration((new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime()) / 1000) : 
                        'N/A'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-green-500" />
                  <div>
                    <p className={`text-xs ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>Messages</p>
                    <p className={`text-sm font-medium ${isLight ? 'text-gray-900' : 'text-white'}`}>
                      {call.messages?.length || 0}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Call Summary Card */}
      {call.summary && (
        <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
          <CardHeader className="pb-2">
            <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
              <TrendingUp className="h-5 w-5 text-blue-500" />
              Call Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`p-4 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'}`}>
              <ScrollArea className="max-h-48">
                <p className={`text-sm leading-relaxed ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                  {call.summary}
                </p>
              </ScrollArea>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics & Tags */}
      {(keyMetrics.length > 0 || tags.length > 0) && (
        <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
          <CardHeader className="pb-2">
            <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
              <PieChart className="h-5 w-5 text-orange-500" />
              Key Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Key Metrics */}
              {keyMetrics.length > 0 && (
                <div className={`p-4 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'}`}>
                  <h4 className={`text-sm font-medium ${isLight ? 'text-gray-700' : 'text-gray-300'} mb-3`}>
                    Key Metrics
                  </h4>
                  <div className="space-y-3">
                    {keyMetrics.map((metric, index) => (
                      <div key={index} className="flex flex-col">
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-xs ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                            {metric.name}
                          </span>
                          <span className={`text-xs font-medium ${isLight ? 'text-gray-900' : 'text-white'}`}>
                            {typeof metric.value === 'number' ? 
                              (metric.value > 1 ? metric.value.toFixed(2) : (metric.value * 100).toFixed(0) + '%') : 
                              String(metric.value)}
                          </span>
                        </div>
                        {typeof metric.value === 'number' && (
                          <Progress 
                            value={metric.value > 1 ? (metric.value > 100 ? 100 : metric.value) : metric.value * 100} 
                            className="h-1.5"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags */}
              {tags.length > 0 && (
                <div className={`p-4 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <Tag className="h-4 w-4 text-blue-500" />
                    <h4 className={`text-sm font-medium ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                      Tags & Categories
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag, index) => (
                      <Badge key={index} variant="outline" className={`${isLight ? 'bg-gray-50' : 'bg-gray-600'}`}>
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Structured Data */}
      {call.artifact?.structuredData && (
        <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
          <CardHeader className="pb-2">
            <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
              <BarChart3 className="h-5 w-5 text-purple-500" />
              Structured Data
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`p-4 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'}`}>
              <ScrollArea className="max-h-60">
                <pre className={`text-xs ${isLight ? 'text-gray-700' : 'text-gray-300'} font-mono whitespace-pre-wrap`}>
                  {JSON.stringify(call.artifact.structuredData, null, 2)}
                </pre>
              </ScrollArea>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CallAnalysis; 