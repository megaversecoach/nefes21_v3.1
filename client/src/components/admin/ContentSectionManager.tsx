// NEFES21 - Ana Sayfa İçerik Bölümü Yönetimi  
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Save,
  X,
  Layout,
  BookOpen,
  Calendar,
  User,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff
} from "lucide-react";

interface ContentSection {
  id: number;
  title: string;
  description?: string;
  sectionType: 'courses' | 'events' | 'personalized' | 'custom';
  isVisible: boolean;
  sortOrder: number;
  maxItems: number;
  filterCriteria?: string;
}

interface SectionForm {
  title: string;
  description: string;
  sectionType: 'courses' | 'events' | 'personalized' | 'custom';
  isVisible: boolean;
  maxItems: number;
  filterCriteria: string;
}

export default function ContentSectionManager() {
  const [sections, setSections] = useState<ContentSection[]>([
    {
      id: 1,
      title: "Popüler Kurslar",
      description: "En çok izlenen ve beğenilen kurslar",
      sectionType: 'courses',
      isVisible: true,
      sortOrder: 1,
      maxItems: 8,
      filterCriteria: 'popular'
    },
    {
      id: 2,
      title: "Canlı Etkinlikler",
      description: "Yaklaşan canlı seminer ve workshoplar",
      sectionType: 'events',
      isVisible: true,
      sortOrder: 2,
      maxItems: 6,
      filterCriteria: 'upcoming'
    },
    {
      id: 3,
      title: "Size Özel",
      description: "İlgi alanlarınıza göre önerilen içerikler",
      sectionType: 'personalized',
      isVisible: true,
      sortOrder: 3,
      maxItems: 8,
      filterCriteria: 'recommended'
    }
  ]);

  const [sectionForm, setSectionForm] = useState<SectionForm>({
    title: '',
    description: '',
    sectionType: 'courses',
    isVisible: true,
    maxItems: 8,
    filterCriteria: ''
  });

  const [editingSection, setEditingSection] = useState<ContentSection | null>(null);
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingSection) {
      // Update existing section
      setSections(prev => prev.map(section => 
        section.id === editingSection.id 
          ? { ...section, ...sectionForm, updatedAt: new Date().toISOString() }
          : section
      ));
    } else {
      // Create new section
      const newSection: ContentSection = {
        id: Date.now(),
        ...sectionForm,
        sortOrder: sections.length + 1
      };
      setSections(prev => [...prev, newSection]);
    }
    
    // Reset form
    resetForm();
  };

  const resetForm = () => {
    setSectionForm({
      title: '',
      description: '',
      sectionType: 'courses',
      isVisible: true,
      maxItems: 8,
      filterCriteria: ''
    });
    setEditingSection(null);
    setShowForm(false);
  };

  const handleEdit = (section: ContentSection) => {
    setEditingSection(section);
    setSectionForm({
      title: section.title,
      description: section.description || '',
      sectionType: section.sectionType,
      isVisible: section.isVisible,
      maxItems: section.maxItems,
      filterCriteria: section.filterCriteria || ''
    });
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (confirm('Bu bölümü silmek istediğinizden emin misiniz?')) {
      setSections(prev => prev.filter(section => section.id !== id));
    }
  };

  const moveSection = (id: number, direction: 'up' | 'down') => {
    setSections(prev => {
      const sortedSections = [...prev].sort((a, b) => a.sortOrder - b.sortOrder);
      const index = sortedSections.findIndex(s => s.id === id);
      
      if (index === -1) return prev;
      if (direction === 'up' && index === 0) return prev;
      if (direction === 'down' && index === sortedSections.length - 1) return prev;
      
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      
      // Swap sort orders
      const currentSection = sortedSections[index];
      const targetSection = sortedSections[targetIndex];
      
      return prev.map(section => {
        if (section.id === currentSection.id) {
          return { ...section, sortOrder: targetSection.sortOrder };
        }
        if (section.id === targetSection.id) {
          return { ...section, sortOrder: currentSection.sortOrder };
        }
        return section;
      });
    });
  };

  const toggleVisibility = (id: number) => {
    setSections(prev => prev.map(section => 
      section.id === id 
        ? { ...section, isVisible: !section.isVisible }
        : section
    ));
  };

  const getSectionTypeIcon = (type: string) => {
    switch (type) {
      case 'courses': return <BookOpen className="w-4 h-4" />;
      case 'events': return <Calendar className="w-4 h-4" />;
      case 'personalized': return <User className="w-4 h-4" />;
      default: return <Layout className="w-4 h-4" />;
    }
  };

  const getSectionTypeName = (type: string) => {
    switch (type) {
      case 'courses': return 'Kurslar';
      case 'events': return 'Etkinlikler';
      case 'personalized': return 'Kişiselleştirilmiş';
      case 'custom': return 'Özel İçerik';
      default: return type;
    }
  };

  const sortedSections = [...sections].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Ana Sayfa İçerik Bölümleri</h2>
          <p className="text-slate-600 mt-1">Ana sayfada görünen bölümleri düzenleyin (Popüler Kurslar, Canlı Etkinlikler, Size Özel vb.)</p>
        </div>
        
        <Button 
          onClick={() => setShowForm(true)}
          className="flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Bölüm Ekle</span>
        </Button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingSection ? 'Bölümü Düzenle' : 'Yeni Bölüm Ekle'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Bölüm Başlığı *</Label>
                  <Input
                    id="title"
                    value={sectionForm.title}
                    onChange={(e) => setSectionForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Örn: Yeni Eklenen Kurslar"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="sectionType">Bölüm Türü</Label>
                  <Select 
                    value={sectionForm.sectionType} 
                    onValueChange={(value: any) => setSectionForm(prev => ({ ...prev, sectionType: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="courses">Kurslar</SelectItem>
                      <SelectItem value="events">Etkinlikler</SelectItem>
                      <SelectItem value="personalized">Kişiselleştirilmiş</SelectItem>
                      <SelectItem value="custom">Özel İçerik</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Açıklama</Label>
                <Textarea
                  id="description"
                  value={sectionForm.description}
                  onChange={(e) => setSectionForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Bu bölüm hakkında kısa açıklama..."
                  rows={2}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxItems">Maksimum Öğe Sayısı</Label>
                  <Input
                    id="maxItems"
                    type="number"
                    min="2"
                    max="20"
                    value={sectionForm.maxItems}
                    onChange={(e) => setSectionForm(prev => ({ ...prev, maxItems: parseInt(e.target.value) || 8 }))}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="filterCriteria">Filtre Kriteri</Label>
                  <Input
                    id="filterCriteria"
                    value={sectionForm.filterCriteria}
                    onChange={(e) => setSectionForm(prev => ({ ...prev, filterCriteria: e.target.value }))}
                    placeholder="Örn: featured, recent, popular"
                  />
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isVisible"
                  checked={sectionForm.isVisible}
                  onChange={(e) => setSectionForm(prev => ({ ...prev, isVisible: e.target.checked }))}
                  className="rounded"
                />
                <Label htmlFor="isVisible">Ana sayfada göster</Label>
              </div>
              
              <div className="flex space-x-2 pt-4">
                <Button type="submit">
                  <Save className="w-4 h-4 mr-2" />
                  {editingSection ? 'Güncelle' : 'Ekle'}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  <X className="w-4 h-4 mr-2" />
                  İptal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Sections List */}
      <div className="space-y-3">
        {sortedSections.map((section) => (
          <Card key={section.id} className={`transition-opacity ${!section.isVisible ? 'opacity-60' : ''}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  {/* Move buttons */}
                  <div className="flex flex-col space-y-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => moveSection(section.id, 'up')}
                      className="h-6 w-6 p-0"
                    >
                      <ChevronUp className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => moveSection(section.id, 'down')}
                      className="h-6 w-6 p-0"
                    >
                      <ChevronDown className="w-3 h-3" />
                    </Button>
                  </div>
                  
                  {/* Section info */}
                  <div className="flex items-center space-x-3">
                    {getSectionTypeIcon(section.sectionType)}
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold text-slate-800">{section.title}</h3>
                        {!section.isVisible && <EyeOff className="w-4 h-4 text-slate-400" />}
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-slate-600">
                        <Badge variant="secondary" className="text-xs">
                          {getSectionTypeName(section.sectionType)}
                        </Badge>
                        <span>•</span>
                        <span>{section.maxItems} öğe</span>
                        {section.filterCriteria && (
                          <>
                            <span>•</span>
                            <span>Filtre: {section.filterCriteria}</span>
                          </>
                        )}
                      </div>
                      {section.description && (
                        <p className="text-sm text-slate-500 mt-1">{section.description}</p>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Action buttons */}
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleVisibility(section.id)}
                    title={section.isVisible ? 'Gizle' : 'Göster'}
                  >
                    {section.isVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(section)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(section.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {sections.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Layout className="w-16 h-16 mx-auto text-slate-400 mb-4" />
              <h3 className="text-xl font-semibold text-slate-600 mb-2">Henüz bölüm eklenmemiş</h3>
              <p className="text-slate-500 mb-6">Ana sayfa için ilk içerik bölümünüzü oluşturun</p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="w-4 h-4 mr-2" />
                İlk Bölümü Ekle
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}