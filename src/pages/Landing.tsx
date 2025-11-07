import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Plane, Users, CheckCircle, MessageSquare, Play, GraduationCap, Calendar, Check, ArrowRight, Star, Megaphone, Clock, MapPin, Phone, Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import logoFull from "@/assets/logo-yuhakway.png";
import conference1 from "@/assets/conference-1.jpg";
import conference2 from "@/assets/conference-2.jpg";
import conference3 from "@/assets/conference-3.jpg";
import conference4 from "@/assets/conference-4.jpg";
import conference5 from "@/assets/conference-5.jpg";
import conference6 from "@/assets/conference-6.jpg";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect, useRef } from "react";

const Landing = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  // Conference images carousel - flowing right to left
  const conferenceImages = [conference1, conference2, conference3, conference4, conference5, conference6];
  const [carouselOffset, setCarouselOffset] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCarouselOffset((prev) => {
        // Calculate the width of one complete set of images
        // Each image is approximately 33.33vw or 400px minimum
        const imageWidth = Math.max(window.innerWidth * 0.3333, 400);
        const setWidth = imageWidth * conferenceImages.length;
        
        // Reset position seamlessly when one full set has passed
        if (prev <= -setWidth) {
          return 0;
        }
        return prev - 1;
      });
    }, 30); // Smooth continuous animation

    return () => clearInterval(interval);
  }, [conferenceImages.length]);

  // Video showcase carousel - auto-scrolling
  const [videoCarouselOffset, setVideoCarouselOffset] = useState(0);
  const videoScrollRef = useRef<HTMLDivElement>(null);

  // Fetch videos from database
  const { data: showcaseVideos = [] } = useQuery({
    queryKey: ['showcase-videos-public'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('showcase_videos')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // Transform data to match the format expected by the carousel
      return data.map((video) => ({
        id: video.id,
        title: video.title_en,
        thumbnail: video.thumbnail_url,
        duration: video.duration,
        category: video.category
      }));
    },
    initialData: [
      {
        id: '1',
        title: "CAMBRIDGE FAIR",
        thumbnail: conference1,
        duration: "12:45",
        category: "Sunday Events"
      },
      {
        id: '2',
        title: "Student Success Story",
        thumbnail: conference2,
        duration: "8:30",
        category: "Interviews"
      },
      {
        id: '3',
        title: "CHESS CHAMP",
        thumbnail: conference3,
        duration: "10:15",
        category: "Cambridge Events"
      },
      {
        id: '4',
        title: "ORI GAMI",
        thumbnail: conference4,
        duration: "6:20",
        category: "Cambridge Events"
      },
      {
        id: '5',
        title: "University Tour",
        thumbnail: conference5,
        duration: "15:00",
        category: "HD Piece"
      },
      {
        id: '6',
        title: "GRANT YUTISH",
        thumbnail: conference6,
        duration: "11:30",
        category: "Speed Quiz"
      }
    ]
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setVideoCarouselOffset((prev) => {
        const cardWidth = 400; // Width of each card including gap
        const setWidth = cardWidth * showcaseVideos.length;
        
        if (prev <= -setWidth) {
          return 0;
        }
        return prev - 0.5; // Slower scroll speed
      });
    }, 20);

    return () => clearInterval(interval);
  }, [showcaseVideos.length]);

  const news = [
    {
      id: 1,
      title: "2025 yil Bahor semestri uchun ariza topshirish boshlandi",
      description: "Janubiy Koreya universitetlariga 2025 yil bahor semestri uchun ariza topshirish jarayoni boshlandi. Iltimos, muddatlarni o'tkazib yubormang!",
      date: "2025-01-15",
      type: "announcement"
    },
    {
      id: 2,
      title: "Yangi stipendiya dasturlari e'lon qilindi",
      description: "Global Korea Scholarship va universitetning o'z stipendiya dasturlari haqida batafsil ma'lumot olish uchun bizga murojaat qiling.",
      date: "2025-01-10",
      type: "news"
    },
    {
      id: 3,
      title: "Bepul maslahat sessiyalari",
      description: "Har hafta shanba kuni soat 14:00 da Janubiy Koreyada o'qish bo'yicha bepul maslahat sessiyalari o'tkaziladi. Telegram kanalimizda ro'yxatdan o'ting.",
      date: "2025-01-05",
      type: "announcement"
    }
  ];


  // Fetch universities in application period
  const { data: universities } = useQuery({
    queryKey: ['universities-in-application'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('universities')
        .select('*')
        .eq('is_active', true)
        .lte('application_start_date', today)
        .gte('application_end_date', today)
        .order('ranking', { ascending: true })
        .limit(4);
      
      if (error) throw error;
      return data;
    }
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-secondary/20 to-background">
      {/* Header */}
      <header className="glass-effect sticky top-0 z-50 border-b border-border/50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 sm:h-20 items-center justify-between gap-2">
            <div className="flex items-center">
              <img src={logoFull} alt="Yuhakway Logo" className="h-10 sm:h-12 md:h-14 w-auto" />
            </div>
            <div className="flex items-center gap-1.5 sm:gap-3">
              <ThemeToggle />
              <LanguageSwitcher />
              <Button variant="ghost" onClick={() => navigate("/auth")} className="hidden sm:inline-flex text-sm">
                {t('nav.login')}
              </Button>
              <Button onClick={() => navigate("/auth")} className="shadow-lg hover:shadow-xl transition-all text-sm px-3 sm:px-4">
                {t('nav.signup')}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-12 sm:py-20 lg:py-32">
        {/* Flowing carousel background - right to left */}
        <div className="absolute inset-0 flex">
          <div 
            className="flex gap-0 h-full"
            style={{ 
              transform: `translateX(${carouselOffset}px)`,
              width: 'max-content'
            }}
          >
            {/* Render images multiple times for seamless loop */}
            {[...Array(5)].map((_, setIndex) => (
              <div key={setIndex} className="flex gap-0 h-full">
                {conferenceImages.map((image, index) => (
                  <div 
                    key={`${setIndex}-${index}`}
                    className="h-full relative flex-shrink-0"
                    style={{ width: '33.33vw', minWidth: '400px' }}
                  >
                    <img 
                      src={image} 
                      alt={`Conference ${index + 1}`} 
                      className="w-full h-full object-cover brightness-75"
                    />
                    {/* Subtle overlay for text readability */}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-black/30 to-black/40" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        
        {/* Decorative gradient overlays for depth */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/50 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-black/30 pointer-events-none" />
        
        <div className="relative container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center text-primary-foreground">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-bold mb-4 sm:mb-6 animate-fade-in-up leading-tight px-2">
              {t('hero.title')}
            </h1>
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl mb-8 sm:mb-10 opacity-95 animate-fade-in-up max-w-2xl mx-auto px-4" style={{ animationDelay: "0.1s" }}>
              {t('hero.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center animate-fade-in-up px-4" style={{ animationDelay: "0.2s" }}>
              <Button 
                size="lg" 
                onClick={() => navigate("/auth")} 
                className="text-base sm:text-lg px-6 sm:px-8 py-5 sm:py-6 bg-white text-primary hover:bg-white/90 shadow-2xl hover:shadow-glow transition-all group w-full sm:w-auto"
              >
                {t('hero.cta.start')}
                <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                onClick={() => window.open('https://t.me/YuhakWay_Uz', '_blank')}
                className="text-base sm:text-lg px-6 sm:px-8 py-5 sm:py-6 bg-transparent text-primary-foreground border-2 border-white/70 hover:bg-white/10 hover:text-primary-foreground hover:border-white/80 shadow-xl font-medium w-full sm:w-auto"
              >
                {t('hero.cta.learn')}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-20 lg:py-32 bg-gradient-to-b from-secondary/20 to-background overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12">
          <div className="text-center animate-fade-in-up">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4 text-gradient px-2">
              {t('landing.showcase.title')}
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto px-4">
              {t('landing.showcase.subtitle')}
            </p>
          </div>
        </div>
        
        <div className="relative h-[400px]" ref={videoScrollRef}>
          <div 
            className="absolute flex gap-6 h-full items-center"
            style={{ 
              transform: `translateX(${videoCarouselOffset}px)`,
              willChange: 'transform'
            }}
          >
            {/* Render multiple sets for seamless loop */}
            {[...Array(4)].map((_, setIndex) => (
              <div key={setIndex} className="flex gap-6 h-full items-center">
                {showcaseVideos.map((video) => (
                  <div 
                    key={`${setIndex}-${video.id}`}
                    className="relative w-[380px] h-[340px] rounded-2xl overflow-hidden group cursor-pointer flex-shrink-0 bg-card border border-border/50 hover:shadow-2xl transition-all duration-500"
                  >
                    {/* Video Thumbnail */}
                    <div className="relative h-[240px] overflow-hidden">
                      <img 
                        src={video.thumbnail} 
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      {/* Dark overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                      
                      {/* Category badge */}
                      <div className="absolute top-4 left-4 bg-primary/90 backdrop-blur-sm text-primary-foreground text-xs font-semibold px-3 py-1.5 rounded-full">
                        {video.category}
                      </div>
                      
                      {/* Play button */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md border-2 border-white/80 flex items-center justify-center group-hover:scale-110 group-hover:bg-white/30 transition-all duration-300">
                          <Play className="w-8 h-8 text-white fill-white ml-1" />
                        </div>
                      </div>

                      {/* Duration badge */}
                      <div className="absolute bottom-4 right-4 bg-black/70 backdrop-blur-sm text-white text-xs font-semibold px-2 py-1 rounded">
                        {video.duration}
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-5 space-y-2">
                      <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-tight">
                        {video.title}
                      </h3>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* View All Button */}
        <div className="text-center mt-12">
          <Button 
            size="lg" 
            variant="outline"
            className="group"
            onClick={() => window.open('https://www.youtube.com/@YuhakWay_Uz', '_blank')}
          >
            {t('landing.showcase.viewAll')}
            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>
      </section>


      {/* Universities in Application Period Section */}
      <section className="py-12 sm:py-20 lg:py-32 bg-secondary/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12 lg:mb-16 animate-fade-in-up">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4 text-gradient px-2">
              {t('landing.universities.title')}
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground px-4">
              {t('landing.universities.subtitle')}
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {universities && universities.length > 0 ? (
              universities.map((university, index) => (
                <Card 
                  key={university.id} 
                  className="border-border/50 bg-card hover:shadow-xl transition-all duration-500 group smooth-hover"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <CardHeader>
                    {university.logo_url && (
                      <div className="w-full h-32 flex items-center justify-center mb-4 bg-muted rounded-lg overflow-hidden group-hover:scale-105 transition-transform duration-300">
                        <img 
                          src={university.logo_url} 
                          alt={university.name_uz || university.name_en} 
                          className="max-w-full max-h-full object-contain p-3"
                        />
                      </div>
                    )}
                    <CardTitle className="text-lg line-clamp-2 leading-tight">
                      {university.name_uz || university.name_en}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                     <div className="flex items-start gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-muted-foreground">
                          {t('landing.universities.applicationDeadline')}: {university.application_end_date ? new Date(university.application_end_date).toLocaleDateString('uz-UZ') : t('landing.universities.notSpecified')}
                        </p>
                      </div>
                    </div>
                    {university.city && (
                      <p className="text-sm text-muted-foreground flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-primary" />
                        {university.city}
                      </p>
                    )}
                    <Button variant="default" className="w-full mt-2 group" size="sm">
                      {t('landing.universities.viewDetails')}
                      <ArrowRight className="ml-2 h-3 w-3 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full text-center py-16">
                <GraduationCap className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground text-lg">
                  {t('landing.universities.noUniversities')}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-12 sm:py-20 lg:py-32">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12 lg:mb-16 animate-fade-in-up">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4 text-gradient px-2">
              {t('landing.pricing.title')}
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto px-4">
              {t('landing.pricing.subtitle')}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-7xl mx-auto">
            {/* COMFORT Plan */}
            <Card className="border-border/50 bg-card hover:shadow-2xl transition-all duration-500 smooth-hover">
              <CardHeader className="text-center space-y-4 pb-8">
                <div>
                  <h3 className="text-2xl font-bold mb-3">{t('landing.pricing.comfort')}</h3>
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-5xl font-bold text-primary">4,000,000</span>
                    <span className="text-muted-foreground text-lg">{t('landing.pricing.som')}</span>
                  </div>
                  <p className="text-sm text-destructive line-through mt-2">{t('landing.pricing.advance')} 10,000,000 {t('landing.pricing.som')}</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <p className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">{t('landing.pricing.byFirm')}</p>
                  <div className="space-y-3">
                    {[
                      t('landing.pricing.feature.universities'),
                      t('landing.pricing.feature.interview'),
                      t('landing.pricing.feature.documents'),
                      t('landing.pricing.feature.mail'),
                      t('landing.pricing.feature.simCard')
                    ].map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                          <Check className="h-4 w-4 text-primary" />
                        </div>
                        <span className="text-sm leading-relaxed">{feature}</span>
                      </div>
                    ))}
                  </div>
                  <p className="font-semibold text-sm uppercase tracking-wide text-muted-foreground pt-4">{t('landing.pricing.byStudent')}</p>
                  <div className="space-y-3">
                    {[
                      t('landing.pricing.feature.applicationFee'),
                      t('landing.pricing.feature.bankStatement2')
                    ].map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="h-6 w-6 rounded-full border-2 border-border flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-muted-foreground leading-relaxed">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <Button className="w-full shadow-lg hover:shadow-xl transition-all group" onClick={() => navigate("/auth")}>
                  {t('landing.pricing.selectPlan')}
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </CardContent>
            </Card>

            {/* SPECIAL Plan */}
            <Card className="border-border/50 bg-card hover:shadow-2xl transition-all duration-500 smooth-hover">
              <CardHeader className="text-center space-y-4 pb-8">
                <div>
                  <h3 className="text-2xl font-bold mb-3">{t('landing.pricing.special')}</h3>
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-5xl font-bold text-primary">5,000,000</span>
                    <span className="text-muted-foreground text-lg">{t('landing.pricing.som')}</span>
                  </div>
                  <p className="text-sm text-destructive line-through mt-2">{t('landing.pricing.advance')} 15,000,000 {t('landing.pricing.som')}</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <p className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">{t('landing.pricing.byFirm')}</p>
                  <div className="space-y-3">
                    {[
                      t('landing.pricing.feature.universities'),
                      t('landing.pricing.feature.interview'),
                      t('landing.pricing.feature.documents'),
                      t('landing.pricing.feature.mail'),
                      t('landing.pricing.feature.bankStatement'),
                      t('landing.pricing.feature.simCard'),
                      t('landing.pricing.feature.embassyDocs')
                    ].map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                          <Check className="h-4 w-4 text-primary" />
                        </div>
                        <span className="text-sm leading-relaxed">{feature}</span>
                      </div>
                    ))}
                  </div>
                  <p className="font-semibold text-sm uppercase tracking-wide text-muted-foreground pt-4">{t('landing.pricing.byStudent')}</p>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="h-6 w-6 rounded-full border-2 border-border flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-muted-foreground leading-relaxed">{t('landing.pricing.feature.applicationFee')}</span>
                    </div>
                  </div>
                </div>
                <Button className="w-full shadow-lg hover:shadow-xl transition-all group" onClick={() => navigate("/auth")}>
                  {t('landing.pricing.selectPlan')}
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </CardContent>
            </Card>

            {/* VIP Plan - Most Preferred */}
            <Card className="border-primary/50 bg-gradient-to-br from-card to-primary/5 hover:shadow-2xl shadow-glow transition-all duration-500 relative border-2 smooth-hover md:scale-105">
              <div className="absolute -top-3 sm:-top-4 left-1/2 -translate-x-1/2 bg-gradient-hero text-primary-foreground px-4 sm:px-6 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-bold shadow-lg">
                ⭐ {t('landing.pricing.mostPopular')}
              </div>
              <CardHeader className="text-center space-y-4 pb-8 pt-6 sm:pt-8">
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-3">{t('landing.pricing.vip')}</h3>
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-4xl sm:text-5xl font-bold text-primary">5000</span>
                    <span className="text-muted-foreground text-base sm:text-lg">$</span>
                  </div>
                  <div className="mt-3 sm:mt-4 p-2.5 sm:p-3 bg-green-500/10 border-2 border-green-500/30 rounded-lg">
                    <p className="text-green-600 dark:text-green-400 font-bold text-xs sm:text-sm flex items-center justify-center gap-2">
                      <Check className="h-4 w-4 sm:h-5 sm:w-5" />
                      {t('landing.pricing.fullRefund')}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {t('landing.pricing.refundCondition')}
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <p className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">{t('landing.pricing.byFirm')}</p>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                    {[
                      t('landing.pricing.feature.universities'),
                      t('landing.pricing.feature.documents'),
                      t('landing.pricing.feature.interview'),
                      t('landing.pricing.feature.mail'),
                      t('landing.pricing.feature.bankStatement'),
                      t('landing.pricing.feature.simCard'),
                      t('landing.pricing.feature.hotelBooking'),
                      t('landing.pricing.feature.airportPickup'),
                      t('landing.pricing.feature.dormitoryHelp'),
                      t('landing.pricing.feature.airTicket'),
                      t('landing.pricing.feature.applicationFee'),
                      t('landing.pricing.feature.embassyDocs')
                    ].map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="rounded-full bg-primary/10 p-1 mt-0.5 flex-shrink-0">
                          <Check className="h-4 w-4 text-primary" />
                        </div>
                        <span className="text-sm leading-relaxed">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <Button className="w-full shadow-2xl hover:shadow-glow transition-all group bg-gradient-hero hover:opacity-90" onClick={() => navigate("/auth")}>
                  {t('landing.pricing.selectPlan')}
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 sm:py-20 lg:py-32 bg-gradient-hero relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-shine opacity-30" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center text-primary-foreground relative z-10">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 sm:mb-6 animate-fade-in-up px-2">
            {t('cta.title')}
          </h2>
          <p className="text-base sm:text-lg md:text-xl mb-8 sm:mb-10 opacity-95 max-w-2xl mx-auto animate-fade-in-up px-4" style={{ animationDelay: "0.1s" }}>
            {t('cta.subtitle')}
          </p>
          <Button 
            size="lg" 
            onClick={() => navigate("/auth")} 
            className="text-base sm:text-lg px-8 sm:px-10 py-5 sm:py-6 bg-white text-primary hover:bg-white/90 shadow-2xl hover:shadow-glow transition-all group animate-scale-in"
            style={{ animationDelay: "0.2s" }}
          >
            {t('cta.button')}
            <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8 sm:py-12 lg:py-16 bg-secondary/20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-10 lg:gap-12 max-w-6xl mx-auto">
            {/* Company Info */}
            <div className="text-center sm:text-left">
              <img src={logoFull} alt="Yuhakway" className="h-10 sm:h-12 md:h-14 w-auto mb-3 sm:mb-4 mx-auto sm:mx-0" />
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t('footer.tagline')}
              </p>
            </div>

            {/* Contact Information */}
            <div className="text-center sm:text-left">
              <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4">Contact Us</h3>
              <div className="space-y-2 sm:space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-2 justify-center sm:justify-start">
                  <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>Tashkent, Uzbekistan</span>
                </div>
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <Phone className="h-4 w-4 flex-shrink-0" />
                  <a href="tel:+998901234567" className="hover:text-primary transition-colors">
                    +998 90 123 45 67
                  </a>
                </div>
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <Mail className="h-4 w-4 flex-shrink-0" />
                  <a href="mailto:info@yuhakway.uz" className="hover:text-primary transition-colors">
                    info@yuhakway.uz
                  </a>
                </div>
              </div>
            </div>

            {/* Social Media */}
            <div className="text-center sm:text-left sm:col-span-2 lg:col-span-1">
              <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4">Follow Us</h3>
              <div className="flex gap-3 justify-center sm:justify-start">
                <a 
                  href="https://t.me/YuhakWay_Uz" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 hover:bg-primary/20 text-primary transition-all hover:scale-110"
                >
                  <MessageSquare className="h-5 w-5" />
                </a>
                <a 
                  href="https://instagram.com/yuhakway" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 hover:bg-primary/20 text-primary transition-all hover:scale-110"
                >
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-border/50 text-center">
            <p className="text-xs sm:text-sm text-muted-foreground">{t('footer.copyright')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
