import { useState } from "react";
import { Link } from "wouter";
import { 
  User, 
  BookOpen, 
  Calendar, 
  Award, 
  Clock,
  TrendingUp,
  Star,
  Play,
  ChevronRight,
  Settings,
  Heart,
  Download,
  Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PageNavigation from "@/components/PageNavigation";

interface UserStats {
  totalCourses: number;
  completedCourses: number;
  totalEvents: number;
  attendedEvents: number;
  certificates: number;
  totalWatchTime: string;
  favoriteTopics: string[];
}

interface RecentActivity {
  id: number;
  type: 'course' | 'event' | 'certificate';
  title: string;
  date: string;
  progress?: number;
  instructor?: string;
}

interface Recommendation {
  id: number;
  type: 'course' | 'event';
  title: string;
  instructor: string;
  rating: number;
  image: string;
  reason: string;
}

const mockUserStats: UserStats = {
  totalCourses: 12,
  completedCourses: 8,
  totalEvents: 25,
  attendedEvents: 18,
  certificates: 6,
  totalWatchTime: "147 saat",
  favoriteTopics: ["Meditasyon", "Astroloji", "Enerji Şifası"]
};

const mockRecentActivity: RecentActivity[] = [
  {
    id: 1,
    type: 'course',
    title: "Mindfulness ve İç Huzur",
    date: "2025-01-24",
    progress: 85,
    instructor: "Dr. Ayşe Kaya"
  },
  {
    id: 2,
    type: 'event',
    title: "Canlı Meditasyon Seansı",
    date: "2025-01-23",
    instructor: "Dr. Ayşe Kaya"
  },
  {
    id: 3,
    type: 'certificate',
    title: "Enerji Şifa Teknikleri Sertifikası",
    date: "2025-01-22"
  },
  {
    id: 4,
    type: 'course',
    title: "Astroloji Temelleri",
    date: "2025-01-21",
    progress: 45,
    instructor: "Mehmet Öztürk"
  }
];

const mockRecommendations: Recommendation[] = [
  {
    id: 1,
    type: 'course',
    title: "İleri Meditasyon Teknikleri",
    instructor: "Dr. Ayşe Kaya",
    rating: 4.9,
    image: "/api/placeholder/300/200",
    reason: "Mindfulness kursunu tamamladığınız için"
  },
  {
    id: 2,
    type: 'event',
    title: "Astroloji Workshop: Geçmiş Yaşam Analizi",
    instructor: "Mehmet Öztürk",
    rating: 4.7,
    image: "/api/placeholder/300/200",
    reason: "Astroloji konularına ilginiz var"
  },
  {
    id: 3,
    type: 'course',
    title: "Çakra Dengeleme ve Enerji Çalışması",
    instructor: "Zehra Demir",
    rating: 4.8,
    image: "/api/placeholder/300/200",
    reason: "Enerji şifası sertifikanız için"
  }
];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'course': return <BookOpen className="w-5 h-5 text-blue-600" />;
      case 'event': return <Calendar className="w-5 h-5 text-purple-600" />;
      case 'certificate': return <Award className="w-5 h-5 text-yellow-600" />;
      default: return <Clock className="w-5 h-5 text-gray-600" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Navigation */}
      <PageNavigation />
      
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold mb-4">Hoş Geldin!</h1>
              <p className="text-xl text-green-100">
                Kişisel gelişim yolculuğunda neredesin?
              </p>
            </div>
            <div className="hidden md:block">
              <div className="w-32 h-32 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                <User className="w-16 h-16" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center space-x-2 text-sm">
            <Link to="/" className="text-blue-600 hover:text-blue-700">Ana Sayfa</Link>
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <span className="text-slate-600">Dashboard</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Toplam Kurs</p>
                <p className="text-3xl font-bold text-blue-600">{mockUserStats.totalCourses}</p>
                <p className="text-sm text-green-600">{mockUserStats.completedCourses} tamamlandı</p>
              </div>
              <BookOpen className="w-12 h-12 text-blue-600 opacity-80" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Etkinlikler</p>
                <p className="text-3xl font-bold text-purple-600">{mockUserStats.totalEvents}</p>
                <p className="text-sm text-green-600">{mockUserStats.attendedEvents} katıldı</p>
              </div>
              <Calendar className="w-12 h-12 text-purple-600 opacity-80" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Sertifikalar</p>
                <p className="text-3xl font-bold text-yellow-600">{mockUserStats.certificates}</p>
                <p className="text-sm text-slate-500">Kazanılan</p>
              </div>
              <Award className="w-12 h-12 text-yellow-600 opacity-80" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">İzleme Süresi</p>
                <p className="text-3xl font-bold text-green-600">{mockUserStats.totalWatchTime}</p>
                <p className="text-sm text-slate-500">Toplam</p>
              </div>
              <Clock className="w-12 h-12 text-green-600 opacity-80" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Recent Activity */}
            <div className="bg-white rounded-lg shadow-md">
              <div className="p-6 border-b">
                <h2 className="text-2xl font-bold text-slate-900">Son Aktiviteler</h2>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {mockRecentActivity.map(activity => (
                    <div key={activity.id} className="flex items-center space-x-4 p-4 bg-slate-50 rounded-lg">
                      {getActivityIcon(activity.type)}
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900">{activity.title}</h3>
                        {activity.instructor && (
                          <p className="text-sm text-slate-600">Eğitmen: {activity.instructor}</p>
                        )}
                        <p className="text-sm text-slate-500">{formatDate(activity.date)}</p>
                        {activity.progress && (
                          <div className="mt-2">
                            <div className="flex items-center justify-between text-sm">
                              <span>İlerleme</span>
                              <span>{activity.progress}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                              <div 
                                className="bg-blue-600 h-2 rounded-full" 
                                style={{ width: `${activity.progress}%` }}
                              ></div>
                            </div>
                          </div>
                        )}
                      </div>
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Progress Chart */}
            <div className="bg-white rounded-lg shadow-md">
              <div className="p-6 border-b">
                <h2 className="text-2xl font-bold text-slate-900">Öğrenme İlerlemesi</h2>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-4">Kurs Tamamlama Oranı</h3>
                    <div className="relative w-32 h-32 mx-auto">
                      <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 36 36">
                        <path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="#e5e7eb"
                          strokeWidth="3"
                        />
                        <path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="#3b82f6"
                          strokeWidth="3"
                          strokeDasharray={`${(mockUserStats.completedCourses / mockUserStats.totalCourses) * 100}, 100`}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-2xl font-bold text-blue-600">
                          {Math.round((mockUserStats.completedCourses / mockUserStats.totalCourses) * 100)}%
                        </span>
                      </div>
                    </div>
                    <p className="text-center text-slate-600 mt-2">
                      {mockUserStats.completedCourses} / {mockUserStats.totalCourses} kurs tamamlandı
                    </p>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-900 mb-4">Favori Konular</h3>
                    <div className="space-y-3">
                      {mockUserStats.favoriteTopics.map((topic, index) => (
                        <div key={topic} className="flex items-center justify-between">
                          <span className="text-slate-700">{topic}</span>
                          <div className="flex items-center space-x-2">
                            <div className="w-20 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-blue-600 h-2 rounded-full" 
                                style={{ width: `${90 - (index * 15)}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-slate-500">{90 - (index * 15)}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-md">
              <div className="p-6 border-b">
                <h2 className="text-xl font-bold text-slate-900">Hızlı İşlemler</h2>
              </div>
              <div className="p-6 space-y-3">
                <Link
                  to="/courses"
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center"
                >
                  <BookOpen className="w-4 h-4 mr-2" />
                  Yeni Kurs Ara
                </Link>
                <Link
                  to="/events"
                  className="w-full bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-700 transition-colors duration-200 flex items-center justify-center"
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  Etkinliklere Katıl
                </Link>
                <Button className="w-full" variant="outline">
                  <Award className="w-4 h-4 mr-2" />
                  Sertifikalarım
                </Button>
                <Button className="w-full" variant="outline">
                  <Settings className="w-4 h-4 mr-2" />
                  Profil Ayarları
                </Button>
              </div>
            </div>

            {/* Recommendations */}
            <div className="bg-white rounded-lg shadow-md">
              <div className="p-6 border-b">
                <h2 className="text-xl font-bold text-slate-900">Önerilenler</h2>
              </div>
              <div className="p-6 space-y-4">
                {mockRecommendations.map(item => (
                  <div key={item.id} className="border border-slate-200 rounded-lg p-4">
                    <img 
                      src={item.image} 
                      alt={item.title}
                      className="w-full h-24 object-cover rounded-lg mb-3"
                    />
                    <h3 className="font-semibold text-slate-900 mb-1">{item.title}</h3>
                    <p className="text-sm text-slate-600 mb-2">Eğitmen: {item.instructor}</p>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-1">
                        <Star className="w-4 h-4 text-yellow-400 fill-current" />
                        <span className="text-sm">{item.rating}</span>
                      </div>
                      <Heart className="w-4 h-4 text-slate-400 hover:text-red-500 cursor-pointer" />
                    </div>
                    <p className="text-xs text-blue-600 mb-3">{item.reason}</p>
                    <Link
                      to={`/${item.type}s/${item.id}`}
                      className="w-full bg-slate-100 text-slate-700 px-3 py-2 rounded font-medium hover:bg-slate-200 transition-colors duration-200 text-center block"
                    >
                      İncele
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}