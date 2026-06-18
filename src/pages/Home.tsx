import { Link } from 'react-router-dom';
import { Map, Sword, BookOpen, Users, ChevronRight } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-900 via-amber-950 to-stone-900 text-white">
      <header className="py-6 px-8">
        <h1 className="text-2xl font-bold text-amber-400">墨家机关城</h1>
      </header>

      <main className="max-w-6xl mx-auto px-8 py-12">
        <div className="text-center mb-16">
          <h2 className="text-5xl font-bold mb-4 text-amber-300">
            探索战国墨家智慧
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            根据《墨子》记载与出土文物，还原战国时期墨家机关城。
            以第一人称视角沉浸式体验古代守城黑科技。
          </p>
          <Link
            to="/game"
            className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white text-lg font-semibold px-8 py-4 rounded-lg transition-colors shadow-lg shadow-amber-900/50"
          >
            进入机关城
            <ChevronRight className="w-5 h-5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <FeatureCard
            icon={<Map className="w-8 h-8" />}
            title="五处建筑"
            description="城墙、城楼、墨家府衙、机关工坊、藏书阁，每处都有独特的历史背景"
          />
          <FeatureCard
            icon={<Sword className="w-8 h-8" />}
            title="守城机关"
            description="连弩车、转射机、籍车，走近即可触发机关演示，看古人如何守城"
          />
          <FeatureCard
            icon={<Users className="w-8 h-8" />}
            title="墨子导览"
            description="跟随墨子虚拟形象，聆听他亲自讲解各处机关的原理与历史"
          />
          <FeatureCard
            icon={<BookOpen className="w-8 h-8" />}
            title="史实依据"
            description="建筑尺寸、机关构造均参考《墨子·备城门》等历史文献记载"
          />
        </div>

        <div className="bg-black/30 rounded-xl p-8 backdrop-blur-sm border border-amber-900/50">
          <h3 className="text-2xl font-bold text-amber-400 mb-6">操作指南</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-900/50 rounded-lg">
                <kbd className="font-mono">W A S D</kbd>
              </div>
              <div>
                <h4 className="font-semibold text-amber-300">移动</h4>
                <p className="text-gray-400 text-sm">使用 WASD 键在机关城中自由行走</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-900/50 rounded-lg">
                <span className="font-mono">鼠标</span>
              </div>
              <div>
                <h4 className="font-semibold text-amber-300">视角</h4>
                <p className="text-gray-400 text-sm">移动鼠标环顾四周，观察城内外景致</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-900/50 rounded-lg">
                <kbd className="font-mono">空格</kbd>
              </div>
              <div>
                <h4 className="font-semibold text-amber-300">跳跃</h4>
                <p className="text-gray-400 text-sm">按空格键跳跃，探索更高处的机关</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-900/50 rounded-lg">
                <kbd className="font-mono">Esc</kbd>
              </div>
              <div>
                <h4 className="font-semibold text-amber-300">解锁鼠标</h4>
                <p className="text-gray-400 text-sm">按 Esc 键解锁鼠标，点击屏幕重新锁定</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 text-center text-gray-500 text-sm">
          <p>采用 Three.js 技术构建 · 低多边形风格 · 支持流畅运行</p>
        </div>
      </main>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="bg-black/30 rounded-xl p-6 backdrop-blur-sm border border-amber-900/30 hover:border-amber-700/50 transition-colors">
      <div className="text-amber-400 mb-4">{icon}</div>
      <h4 className="text-lg font-semibold text-amber-300 mb-2">{title}</h4>
      <p className="text-gray-400 text-sm leading-relaxed">{description}</p>
    </div>
  );
}
