import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { DollarSign, Clock, Zap, BarChart3, TrendingUp } from 'lucide-react';
import { VapiCall, VapiCost } from '@/types/vapi';
import { formatCurrency } from './utils';

interface CallCostProps {
  call: VapiCall;
  isLight?: boolean;
}

const CallCost: React.FC<CallCostProps> = ({ call, isLight = false }) => {
  const totalCost = call.cost || 0;
  const costs = call.costs || [];
  const costBreakdown = call.costBreakdown || call.artifact?.cost;

  const hasCostData = totalCost > 0 || costs.length > 0 || costBreakdown;

  if (!hasCostData) {
    return (
      <div className={`${isLight ? 'bg-gray-100' : 'bg-gray-800'} rounded-lg p-4`}>
        <div className="text-center py-8">
          <DollarSign className={`h-12 w-12 mx-auto ${isLight ? 'text-gray-400' : 'text-gray-600'} mb-4`} />
          <h3 className={`text-lg font-medium ${isLight ? 'text-gray-900' : 'text-white'} mb-2`}>No Cost Data</h3>
          <p className="text-gray-500">Cost information is not available for this call.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Total Cost Overview */}
      <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
        <CardHeader>
          <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
            <DollarSign className="h-5 w-5 text-green-500" />
            Total Call Cost
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center">
            <p className={`text-4xl font-bold ${isLight ? 'text-gray-900' : 'text-white'} mb-2`}>
              {formatCurrency(totalCost)}
            </p>
            <Badge variant="outline" className="text-green-600">
              {call.status === 'ended' ? 'Final Cost' : 'Estimated Cost'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Cost Breakdown by Service */}
      {costs.length > 0 && (
        <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
          <CardHeader>
            <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
              <BarChart3 className="h-5 w-5 text-blue-500" />
              Cost Breakdown by Service
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(() => {
                // Group costs by type and provider to avoid duplicates
                const groupedCosts = costs.reduce((acc: any, cost: VapiCost) => {
                  const key = `${cost.type}-${cost.provider || 'unknown'}`;
                  if (!acc[key]) {
                    acc[key] = { ...cost };
                  } else {
                    // Combine costs if duplicate
                    acc[key].cost += cost.cost;
                    acc[key].minutes += cost.minutes || 0;
                  }
                  return acc;
                }, {});

                return Object.values(groupedCosts).map((cost: any, index: number) => (
                  <div key={index} className={`p-4 rounded-lg border ${isLight ? 'bg-white border-gray-200' : 'bg-gray-700 border-gray-600'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {cost.type}
                        </Badge>
                        <span className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                          {cost.provider}
                        </span>
                      </div>
                      <span className={`font-semibold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                        {formatCurrency(cost.cost)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 text-gray-500" />
                      <span className={`${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                        {cost.minutes} minutes
                      </span>
                      <span className={`${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                        @ {cost.minutes > 0 ? formatCurrency(cost.cost / cost.minutes) : '$NaN'}/min
                      </span>
                    </div>
                    <div className="mt-2">
                      <Progress 
                        value={(cost.cost / totalCost) * 100} 
                        className="h-2"
                      />
                      <p className={`text-xs mt-1 ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                        {((cost.cost / totalCost) * 100).toFixed(1)}% of total cost
                      </p>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detailed Cost Breakdown */}
      {costBreakdown && (
        <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
          <CardHeader>
            <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
              <TrendingUp className="h-5 w-5 text-purple-500" />
              Detailed Cost Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Transport Costs */}
              {costBreakdown.transport !== undefined && (
                <div className={`p-3 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'}`}>
                  <h4 className={`font-medium ${isLight ? 'text-gray-900' : 'text-white'} mb-2`}>Transport</h4>
                  <p className={`text-2xl font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                    {formatCurrency(costBreakdown.transport)}
                  </p>
                </div>
              )}

              {/* TTS Costs */}
              {costBreakdown.tts !== undefined && (
                <div className={`p-3 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'}`}>
                  <h4 className={`font-medium ${isLight ? 'text-gray-900' : 'text-white'} mb-2`}>Text-to-Speech</h4>
                  <p className={`text-2xl font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                    {formatCurrency(costBreakdown.tts)}
                  </p>
                </div>
              )}

              {/* STT Costs */}
              {costBreakdown.stt !== undefined && (
                <div className={`p-3 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'}`}>
                  <h4 className={`font-medium ${isLight ? 'text-gray-900' : 'text-white'} mb-2`}>Speech-to-Text</h4>
                  <p className={`text-2xl font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                    {formatCurrency(costBreakdown.stt)}
                  </p>
                </div>
              )}

              {/* LLM Costs */}
              {costBreakdown.llm !== undefined && (
                <div className={`p-3 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'}`}>
                  <h4 className={`font-medium ${isLight ? 'text-gray-900' : 'text-white'} mb-2`}>Language Model</h4>
                  <p className={`text-2xl font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                    {formatCurrency(costBreakdown.llm)}
                  </p>
                </div>
              )}

              {/* Analysis Costs */}
              {costBreakdown.analysisCostBreakdown && (
                <div className={`p-3 rounded-lg ${isLight ? 'bg-white' : 'bg-gray-700'} col-span-full`}>
                  <h4 className={`font-medium ${isLight ? 'text-gray-900' : 'text-white'} mb-3`}>Analysis Breakdown</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Summary</p>
                      <p className={`font-semibold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                        {formatCurrency(costBreakdown.analysisCostBreakdown.summary)}
                      </p>
                    </div>
                    <div>
                      <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Structured Data</p>
                      <p className={`font-semibold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                        {formatCurrency(costBreakdown.analysisCostBreakdown.structuredData)}
                      </p>
                    </div>
                    <div>
                      <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Success Evaluation</p>
                      <p className={`font-semibold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                        {formatCurrency(costBreakdown.analysisCostBreakdown.successEvaluation)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cost Efficiency Metrics */}
      {totalCost > 0 && call.startedAt && call.endedAt && (
        <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
          <CardHeader>
            <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
              <Zap className="h-5 w-5 text-yellow-500" />
              Cost Efficiency
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className={`text-xl font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                  {formatCurrency(totalCost / ((new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime()) / 60000))}
                </p>
                <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Cost per Minute</p>
              </div>
              <div className="text-center">
                <p className={`text-xl font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                  {call.messages ? formatCurrency(totalCost / call.messages.length) : 'N/A'}
                </p>
                <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Cost per Message</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CallCost; 