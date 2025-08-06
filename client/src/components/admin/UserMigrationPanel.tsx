// NEFES21 Admin Panel - User Migration System
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { 
  Database,
  Upload,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Download,
  Package,
  FileText,
  Globe,
  History,
  RefreshCw
} from "lucide-react";

interface MigrationLog {
  id: number;
  batchId: string;
  sourceWebsite: string;
  totalUsers: number;
  successfulMigrations: number;
  failedMigrations: number;
  status: string;
  startedAt: string;
  completedAt?: string;
}

interface MembershipPackage {
  id: number;
  name: string;
  description: string;
  price: string;
  features: string[];
  isActive: boolean;
}

export default function UserMigrationPanel() {
  const [sourceWebsite, setSourceWebsite] = useState('');
  const [migrationData, setMigrationData] = useState('');
  const [migrationFormat, setMigrationFormat] = useState('json');
  const [activeTab, setActiveTab] = useState('packages');
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get membership packages
  const { data: packages, isLoading: packagesLoading } = useQuery({
    queryKey: ['/api/migration/packages'],
    retry: false
  });

  // Get migration history
  const { data: migrationHistory, isLoading: historyLoading } = useQuery({
    queryKey: ['/api/migration/history'],
    retry: false
  });

  // Initialize packages mutation
  const initPackagesMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/migration/init-packages", {});
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Membership packages initialized successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/migration/packages'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to initialize packages",
        variant: "destructive"
      });
    }
  });

  // User migration mutation
  const migrationMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/migration/users", data);
    },
    onSuccess: (data: any) => {
      toast({
        title: "Migration Completed",
        description: data.data.message,
      });
      setMigrationData('');
      setSourceWebsite('');
      queryClient.invalidateQueries({ queryKey: ['/api/migration/history'] });
    },
    onError: (error: any) => {
      toast({
        title: "Migration Failed",
        description: error.message || "Failed to migrate users",
        variant: "destructive"
      });
    }
  });

  const handleMigration = () => {
    if (!sourceWebsite || !migrationData.trim()) {
      toast({
        title: "Missing Information",
        description: "Please select source website and provide user data",
        variant: "destructive"
      });
      return;
    }

    try {
      let userData;
      
      if (migrationFormat === 'json') {
        userData = JSON.parse(migrationData);
      } else if (migrationFormat === 'csv') {
        // Simple CSV parsing - in production, use a proper CSV parser
        const lines = migrationData.split('\n');
        const headers = lines[0].split(',');
        userData = lines.slice(1).map(line => {
          const values = line.split(',');
          const obj: any = {};
          headers.forEach((header, index) => {
            obj[header.trim()] = values[index]?.trim();
          });
          return obj;
        });
      } else {
        throw new Error('Unsupported format');
      }

      if (!Array.isArray(userData)) {
        userData = [userData];
      }

      migrationMutation.mutate({
        sourceWebsite,
        userData,
        batchId: `migration_${sourceWebsite}_${Date.now()}`
      });
    } catch (error) {
      toast({
        title: "Data Format Error",
        description: "Invalid data format. Please check your JSON/CSV syntax.",
        variant: "destructive"
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-500', icon: Clock },
      processing: { color: 'bg-blue-500', icon: RefreshCw },
      completed: { color: 'bg-green-500', icon: CheckCircle },
      failed: { color: 'bg-red-500', icon: XCircle }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;
    
    return (
      <Badge className={`${config.color} text-white`}>
        <Icon className="w-3 h-3 mr-1" />
        {status}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('tr-TR');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Database className="w-6 h-6" />
        <h2 className="text-2xl font-bold">User Migration System</h2>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="packages">Membership Packages</TabsTrigger>
          <TabsTrigger value="migration">User Migration</TabsTrigger>
          <TabsTrigger value="history">Migration History</TabsTrigger>
        </TabsList>

        {/* Membership Packages Tab */}
        <TabsContent value="packages" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Package className="w-5 h-5" />
                <span>Membership Packages</span>
              </CardTitle>
              <CardDescription>
                Manage user membership packages for the unified platform
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!(packages as any)?.data?.length ? (
                <div className="text-center py-8">
                  <Package className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600 mb-4">No membership packages found</p>
                  <Button 
                    onClick={() => initPackagesMutation.mutate()}
                    disabled={initPackagesMutation.isPending}
                  >
                    {initPackagesMutation.isPending ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Initializing...
                      </>
                    ) : (
                      <>
                        <Package className="w-4 h-4 mr-2" />
                        Initialize Default Packages
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {(packages as any)?.data?.map((pkg: MembershipPackage) => (
                    <Card key={pkg.id} className="border-l-4 border-l-blue-500">
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-lg">{pkg.name}</CardTitle>
                          <Badge variant={pkg.isActive ? "default" : "secondary"}>
                            {pkg.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <CardDescription>{pkg.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold mb-2">₺{pkg.price}</div>
                        <ul className="text-sm space-y-1">
                          {pkg.features?.map((feature, index) => (
                            <li key={index} className="flex items-center">
                              <CheckCircle className="w-3 h-3 mr-2 text-green-500" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* User Migration Tab */}
        <TabsContent value="migration" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Upload className="w-5 h-5" />
                <span>Migrate Users</span>
              </CardTitle>
              <CardDescription>
                Import users from nefes21.com, nefes21.org, and kisiselgelisim.tv
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="sourceWebsite">Source Website</Label>
                  <Select value={sourceWebsite} onValueChange={setSourceWebsite}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select source website" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nefes21.com">nefes21.com</SelectItem>
                      <SelectItem value="nefes21.org">nefes21.org</SelectItem>
                      <SelectItem value="kisiselgelisim.tv">kisiselgelisim.tv</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="format">Data Format</Label>
                  <Select value={migrationFormat} onValueChange={setMigrationFormat}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="json">JSON</SelectItem>
                      <SelectItem value="csv">CSV</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="migrationData">User Data</Label>
                <div className="space-y-2">
                  <Textarea
                    id="migrationData"
                    value={migrationData}
                    onChange={(e) => setMigrationData(e.target.value)}
                    placeholder={
                      migrationFormat === 'json' 
                        ? `[
  {
    "email": "user@example.com",
    "ad_soyad": "John Doe",
    "kullanici_adi": "johndoe",
    "sifre_hash": "hashed_password",
    "kayit_tarihi": "2024-01-01",
    "paket_id": 1,
    "telefon": "+90555123456",
    "son_giris": "2024-12-01"
  }
]`
                        : `email,ad_soyad,kullanici_adi,sifre_hash,kayit_tarihi,paket_id,telefon,son_giris
user@example.com,John Doe,johndoe,hashed_password,2024-01-01,1,+90555123456,2024-12-01`
                    }
                    rows={12}
                    className="font-mono text-sm"
                  />
                  <div className="text-sm text-gray-600">
                    <strong>Desteklenen alanlar:</strong> email, ad_soyad, kullanici_adi, sifre_hash, kayit_tarihi, paket_id, telefon, son_giris, profil_resmi
                  </div>
                  {migrationData && (
                    <div className="text-sm text-blue-600">
                      {(() => {
                        try {
                          const data = migrationFormat === 'json' ? JSON.parse(migrationData) : migrationData.split('\n').length - 1;
                          const count = Array.isArray(data) ? data.length : data;
                          return `${count} kullanıcı tespit edildi`;
                        } catch {
                          return 'Veri formatını kontrol edin';
                        }
                      })()}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex space-x-2">
                <Button 
                  onClick={handleMigration}
                  disabled={migrationMutation.isPending || !sourceWebsite || !migrationData.trim()}
                  className="flex-1"
                >
                  {migrationMutation.isPending ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Migrating Users...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Start Migration
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Migration History Tab */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <History className="w-5 h-5" />
                <span>Migration History</span>
              </CardTitle>
              <CardDescription>
                View past user migration operations
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!(migrationHistory as any)?.data?.length ? (
                <div className="text-center py-8">
                  <History className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600">No migration history found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(migrationHistory as any).data.map((log: MigrationLog) => (
                    <Card key={log.id} className="border">
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h4 className="font-semibold flex items-center space-x-2">
                              <Globe className="w-4 h-4" />
                              <span>{log.sourceWebsite}</span>
                            </h4>
                            <p className="text-sm text-gray-600">Batch ID: {log.batchId}</p>
                          </div>
                          {getStatusBadge(log.status)}
                        </div>

                        <div className="grid gap-4 md:grid-cols-3 mb-4">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-blue-600">{log.totalUsers}</div>
                            <div className="text-sm text-gray-600">Total Users</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-green-600">{log.successfulMigrations}</div>
                            <div className="text-sm text-gray-600">Successful</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-red-600">{log.failedMigrations}</div>
                            <div className="text-sm text-gray-600">Failed</div>
                          </div>
                        </div>

                        {log.successfulMigrations > 0 && (
                          <Progress 
                            value={(log.successfulMigrations / log.totalUsers) * 100} 
                            className="mb-2"
                          />
                        )}

                        <div className="flex justify-between items-center text-sm text-gray-600">
                          <span>Started: {formatDate(log.startedAt)}</span>
                          {log.completedAt && (
                            <span>Completed: {formatDate(log.completedAt)}</span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}