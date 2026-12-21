
import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import HomePage from "./pages/HomePage";
import FeatureDetail from "./pages/FeatureDetail";
import SolutionDetail from "./pages/SolutionDetail";
import HowItWorks from "./pages/HowItWorks";
import CatalogPage from "./pages/CatalogPage";
import NotFound from "./pages/NotFound";

import { featurePages } from "./data/featurePages";
import { solutionPages } from "./data/solutionPages";

import {
  navigationFeatures,
  solutionsData
} from "./data/features";

import "./App.css";

function App() {
  return (
    <BrowserRouter>

      <Navbar />

      <Routes>

        {/* HOME */}
        <Route
          path="/"
          element={<HomePage />}
        />

        {/* HOW IT WORKS */}
        <Route
          path="/how-it-works"
          element={<HowItWorks />}
        />

        {/* ALL FEATURES */}
        <Route
          path="/features"
          element={
            <CatalogPage
              title="Explore ElectionSetu Features"
              description="Explore the available platform features and workflows."
              items={navigationFeatures}
            />
          }
        />

        {/* INDIVIDUAL FEATURE PAGES */}
        {Object.entries(featurePages).map(([slug, data]) => (
          <Route
            key={slug}
            path={`/features/${slug}`}
            element={<FeatureDetail data={data} />}
          />
        ))}

        {/* ALL SOLUTIONS */}
        <Route
          path="/solutions"
          element={
            <CatalogPage
              title="Election Solutions"
              description="Explore ElectionSetu solutions for different election levels."
              items={solutionsData}
            />
          }
        />

        {/* INDIVIDUAL SOLUTION PAGES */}
        {Object.entries(solutionPages).map(([slug, data]) => (
          <Route
            key={slug}
            path={`/solutions/${slug}`}
            element={<SolutionDetail data={data} />}
          />
        ))}

        {/* PAGE NOT FOUND */}
        <Route
          path="*"
          element={<NotFound />}
        />

      </Routes>

      <Footer />

    </BrowserRouter>
  );
}

export default App;
