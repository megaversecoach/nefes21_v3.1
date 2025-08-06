import { useState } from "react";
import { Link, useParams } from "wouter";
import { 
  Play, 
  Star, 
  Clock, 
  Users, 
  BookOpen,
  ChevronRight,
  Award,
  Download,
  Heart,
  Share2,
  CheckCircle,
  Lock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PageNavigation from "@/components/PageNavigation";

interface CourseModule {
  id: number;
  title: string;
  duration: string;
  isCompleted: boolean;
  isLocked: boolean;
  videoUrl?: string;
}

interface CourseDetail {
  id: number;
  title: string;
  description: string;
  longDescription: string;
  instructor: string;
  instructorBio: string;
  instructorImage: string;
  duration: string;
  level: string;
  rating: number;
  studentsCount: number;
  price: number;
  image: string;
  category: string;
  tags: string[];
  modules: CourseModule[];
  whatYouWillLearn: string[];
  requirements: string[];
}

// Mock data - gerçek uygulamada API'den gelecek
const mockCourseDetail: CourseDetail = {
  id: 1,
  title: "Mindfulness ve İç Huzur",
  description: "Günlük yaşamda mindfulness tekniklerini öğrenin ve iç huzurunuzu bulun",
  longDescription: "Bu kapsamlı kurs, modern yaşamın stresinden uzaklaşıp iç huzurunuzu bulmanız için tasarlanmıştır. Mindfulness felsefesinin temellerinden başlayarak, günlük hayatta uygulayabileceğiniz pratik tekniklere kadar geniş bir yelpazede eğitim alacaksınız. Dr. Ayşe Kaya'nın 15 yıllık deneyimi ve bilimsel yaklaşımıyla, meditasyon ve farkındalık çalışmalarını hayatınızın bir parçası haline getirmeyi öğreneceksiniz.",
  instructor: "Dr. Ayşe Kaya",
  instructorBio: "Psikoloji doktoru ve mindfulness uzmanı. 15 yıldır kişisel gelişim alanında çalışıyor.",
  instructorImage: "/api/placeholder/100/100",
  duration: "8 hafta",
  level: "Başlangıç",
  rating: 4.8,
  studentsCount: 1250,
  price: 299,
  image: "/api/placeholder/800/400",
  category: "Kişisel Gelişim",
  tags: ["Mindfulness", "Meditasyon", "Stres Yönetimi", "İç Huzur"],
  whatYouWillLearn: [
    "Mindfulness felsefesinin temellerini anlama",
    "Günlük yaşamda meditasyon tekniklerini uygulama",
    "Stres ve kaygı yönetimi stratejileri",
    "Farkındalık temelli yaşam tarzı geliştirme",
    "Nefes çalışmaları ve beden farkındalığı",
    "Zorlu durumlarla başa çıkma teknikleri"
  ],
  requirements: [
    "Herhangi bir ön bilgi gerekmiyor",
    "Günde en az 15 dakika praktik yapma isteği",
    "Açık zihin ve öğrenme arzusu"
  ],
  modules: [
    {
      id: 1,
      title: "Mindfulness Nedir?",
      duration: "45 dakika",
      isCompleted: true,
      isLocked: false,
      videoUrl: "/videos/module-1"
    },
    {
      id: 2,
      title: "Temel Nefes Teknikleri",
      duration: "60 dakika",
      isCompleted: true,
      isLocked: false,
      videoUrl: "/videos/module-2"
    },
    {
      id: 3,
      title: "Beden Tarama Meditasyonu",
      duration: "55 dakika",
      isCompleted: false,
      isLocked: false,
      videoUrl: "/videos/module-3"
    },
    {
      id: 4,
      title: "Günlük Yaşamda Farkındalık",
      duration: "50 dakika",
      isCompleted: false,
      isLocked: true
    },
    {
      id: 5,
      title: "Stres Yönetimi Teknikleri",
      duration: "65 dakika",
      isCompleted: false,
      isLocked: true
    },
    {
      id: 6,
      title: "İleri Meditasyon Uygulamaları",
      duration: "70 dakika",
      isCompleted: false,
      isLocked: true
    }
  ]
};

export default function CourseDetail() {
  const params = useParams();
  // SEO uyumlu: slug varsa slug kullan, yoksa ID'yi slug olarak kabul et
  const courseSlugOrId = params.slug || params.id || '1';
  const [activeTab, setActiveTab] = useState('overview');
  const [isEnrolled, setIsEnrolled] = useState(true); // Mock enrollment status

  const course = mockCourseDetail; // Gerçek uygulamada API'den courseSlugOrId ile gelecek

  const handleEnroll = () => {
    setIsEnrolled(true);
    // Gerçek uygulamada enrollment API'si çağrılacak
  };

  const handleModuleClick = (module: CourseModule) => {
    if (!module.isLocked && isEnrolled) {
      // Video oynatma veya detay sayfasına yönlendirme
      console.log(`Opening module: ${module.title}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Navigation */}
      <PageNavigation />
      
      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center space-x-2 text-sm">
            <Link to="/" className="text-blue-600 hover:text-blue-700">Ana Sayfa</Link>
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <Link to="/courses" className="text-blue-600 hover:text-blue-700">Kurslar</Link>
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <span className="text-slate-600">{course.title}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Hero Section */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden mb-8">
              <img 
                src={course.image} 
                alt={course.title}
                className="w-full h-64 object-cover"
              />
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                    {course.category}
                  </span>
                  <span className="text-slate-600">{course.level}</span>
                </div>
                
                <h1 className="text-3xl font-bold text-slate-900 mb-4">{course.title}</h1>
                <p className="text-lg text-slate-600 mb-6">{course.description}</p>
                
                <div className="flex items-center space-x-6 mb-6">
                  <div className="flex items-center space-x-1">
                    <Star className="w-5 h-5 text-yellow-400 fill-current" />
                    <span className="font-medium">{course.rating}</span>
                    <span className="text-slate-500">({course.studentsCount} öğrenci)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="w-5 h-5 text-slate-400" />
                    <span className="text-slate-600">{course.duration}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Users className="w-5 h-5 text-slate-400" />
                    <span className="text-slate-600">{course.studentsCount} öğrenci</span>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {course.tags.map(tag => (
                    <span key={tag} className="bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-sm">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-lg shadow-md mb-8">
              <div className="border-b">
                <nav className="flex space-x-8 px-6">
                  {[
                    { id: 'overview', label: 'Genel Bakış' },
                    { id: 'curriculum', label: 'Müfredat' },
                    { id: 'instructor', label: 'Eğitmen' },
                    { id: 'reviews', label: 'Yorumlar' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors duration-200 ${
                        activeTab === tab.id
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="p-6">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-4">Kurs Hakkında</h3>
                      <p className="text-slate-700 leading-relaxed">{course.longDescription}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-4">Neler Öğreneceksiniz?</h3>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {course.whatYouWillLearn.map((item, index) => (
                          <li key={index} className="flex items-start space-x-3">
                            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                            <span className="text-slate-700">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-4">Gereksinimler</h3>
                      <ul className="space-y-2">
                        {course.requirements.map((req, index) => (
                          <li key={index} className="flex items-start space-x-3">
                            <div className="w-2 h-2 bg-blue-600 rounded-full mt-2.5 flex-shrink-0"></div>
                            <span className="text-slate-700">{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {activeTab === 'curriculum' && (
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 mb-6">Kurs Müfredatı</h3>
                    <div className="space-y-3">
                      {course.modules.map((module, index) => (
                        <div 
                          key={module.id}
                          className={`border rounded-lg p-4 transition-colors duration-200 ${
                            module.isLocked && !isEnrolled
                              ? 'bg-slate-50 border-slate-200'
                              : 'bg-white border-slate-200 hover:border-blue-300 cursor-pointer'
                          }`}
                          onClick={() => handleModuleClick(module)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                                module.isCompleted
                                  ? 'bg-green-100 text-green-600'
                                  : module.isLocked
                                  ? 'bg-slate-100 text-slate-400'
                                  : 'bg-blue-100 text-blue-600'
                              }`}>
                                {module.isCompleted ? (
                                  <CheckCircle className="w-4 h-4" />
                                ) : module.isLocked ? (
                                  <Lock className="w-4 h-4" />
                                ) : (
                                  index + 1
                                )}
                              </div>
                              <div>
                                <h4 className="font-medium text-slate-900">{module.title}</h4>
                                <div className="flex items-center space-x-2 text-sm text-slate-500">
                                  <Clock className="w-4 h-4" />
                                  <span>{module.duration}</span>
                                </div>
                              </div>
                            </div>
                            {!module.isLocked && isEnrolled && (
                              <Play className="w-5 h-5 text-blue-600" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'instructor' && (
                  <div className="flex items-start space-x-6">
                    <img 
                      src={course.instructorImage} 
                      alt={course.instructor}
                      className="w-24 h-24 rounded-full object-cover"
                    />
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-2">{course.instructor}</h3>
                      <p className="text-slate-700 leading-relaxed">{course.instructorBio}</p>
                    </div>
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 mb-6">Öğrenci Yorumları</h3>
                    <p className="text-slate-600">Yorumlar yakında eklenecek...</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6 sticky top-8">
              <div className="text-center mb-6">
                <div className="text-3xl font-bold text-blue-600 mb-2">₺{course.price}</div>
                <p className="text-slate-600">Tek seferlik ödeme</p>
              </div>

              {isEnrolled ? (
                <div className="space-y-3">
                  <Button className="w-full bg-green-600 hover:bg-green-700">
                    <Play className="w-4 h-4 mr-2" />
                    Kursa Devam Et
                  </Button>
                  <Button variant="outline" className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Sertifika İndir
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <Button 
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    onClick={handleEnroll}
                  >
                    <BookOpen className="w-4 h-4 mr-2" />
                    Kursa Kaydol
                  </Button>
                  <Button variant="outline" className="w-full">
                    <Heart className="w-4 h-4 mr-2" />
                    Favorilere Ekle
                  </Button>
                </div>
              )}

              <div className="flex space-x-2 mt-4">
                <Button variant="outline" size="sm" className="flex-1">
                  <Share2 className="w-4 h-4 mr-2" />
                  Paylaş
                </Button>
                <Button variant="outline" size="sm" className="flex-1">
                  <Award className="w-4 h-4 mr-2" />
                  Hediye Et
                </Button>
              </div>

              <div className="mt-6 pt-6 border-t">
                <h4 className="font-semibold text-slate-900 mb-4">Bu kursta:</h4>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-center space-x-3">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span>8 haftalık kapsamlı eğitim</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <BookOpen className="w-4 h-4 text-slate-400" />
                    <span>6 modül ve pratik uygulamalar</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <Award className="w-4 h-4 text-slate-400" />
                    <span>Tamamlama sertifikası</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <Users className="w-4 h-4 text-slate-400" />
                    <span>Topluluk desteği</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}