import { Navigate, Route, Routes } from 'react-router-dom';
import Home from '../pages/Home';
import Dashboard from '../pages/Dashboard';
import Login from '../pages/Login';
import Register from '../pages/Register';
import History from '../pages/History';
import NotFound from '../pages/NotFound';

import MergePDF from '../tools/MergePDF';
import SplitPDF from '../tools/SplitPDF';
import RemovePages from '../tools/RemovePages';
import RotatePDF from '../tools/RotatePDF';
import AddPageNumbers from '../tools/AddPageNumbers';
import AddWatermark from '../tools/AddWatermark';
import ImageToPDF from '../tools/ImageToPDF';
import HTMLToPDF from '../tools/HTMLToPDF';
import WordToPDF from '../tools/WordToPDF';
import PDFToImage from '../tools/PDFToImage';
import ExtractText from '../tools/ExtractText';
import CompressPDF from '../tools/CompressPDF';
import ProtectPDF from '../tools/ProtectPDF';
import UnlockPDF from '../tools/UnlockPDF';
import SignPDF from '../tools/SignPDF';
import MetadataPDF from '../tools/MetadataPDF';

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/history" element={<History />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/tools" element={<Navigate to="/dashboard" replace />} />
      <Route path="/tools/merge" element={<MergePDF />} />
      <Route path="/tools/split" element={<SplitPDF />} />
      <Route path="/tools/remove-pages" element={<RemovePages />} />
      <Route path="/tools/rotate" element={<RotatePDF />} />
      <Route path="/tools/page-numbers" element={<AddPageNumbers />} />
      <Route path="/tools/watermark" element={<AddWatermark />} />
      <Route path="/tools/images-to-pdf" element={<ImageToPDF />} />
      <Route path="/tools/html-to-pdf" element={<HTMLToPDF />} />
      <Route path="/tools/word-to-pdf" element={<WordToPDF />} />
      <Route path="/tools/pdf-to-images" element={<PDFToImage />} />
      <Route path="/tools/extract-text" element={<ExtractText />} />
      <Route path="/tools/compress" element={<CompressPDF />} />
      <Route path="/tools/protect" element={<ProtectPDF />} />
      <Route path="/tools/unlock" element={<UnlockPDF />} />
      <Route path="/tools/sign" element={<SignPDF />} />
      <Route path="/tools/metadata" element={<MetadataPDF />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;
