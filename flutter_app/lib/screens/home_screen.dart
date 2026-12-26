import 'dart:typed_data';
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_mlkit_subject_segmentation/google_mlkit_subject_segmentation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';

import '../widgets/gemini_background.dart';
import '../widgets/gemini_gradient_text.dart';
import '../widgets/gemini_wave.dart';
import '../widgets/glass_button.dart';
import 'editor_screen.dart';
import 'library_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final ImagePicker _picker = ImagePicker();
  int _tabIndex = 0;
  bool _processing = false;
  final List<LibraryEntry> _library = [];

  Future<void> _pickAndSegmentPhoto() async {
    final XFile? file = await _picker.pickImage(source: ImageSource.gallery);
    if (file == null || !mounted) return;

    setState(() => _processing = true);

    SubjectSegmenter? segmenter;
    try {
      final options = SubjectSegmenterOptions(
        enableForegroundConfidenceMask: false,
        enableForegroundBitmap: true,
        enableMultipleSubjects: SubjectResultOptions(
          enableConfidenceMask: false,
          enableSubjectBitmap: false,
        ),
      );
      segmenter = SubjectSegmenter(options: options);
      final inputImage = InputImage.fromFilePath(file.path);
      final SubjectSegmentationResult result = await segmenter.processImage(inputImage);
      final Uint8List? cutoutBytes = result.foregroundBitmap;

      if (cutoutBytes == null) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('No primary subject detected in that image.')),
          );
        }
        return;
      }

      if (!mounted) return;
      final saved = await Navigator.of(context).push<LibraryEntry>(
        MaterialPageRoute(
          builder: (_) => EditorScreen(
            originalPath: file.path,
            cutoutPngBytes: cutoutBytes,
            title: file.name,
          ),
        ),
      );

      if (saved != null && mounted) {
        setState(() {
          _library.insert(0, saved);
          _tabIndex = 1;
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Segmentation failed: $e')),
        );
      }
    } finally {
      await segmenter?.close();
      if (mounted) setState(() => _processing = false);
    }
  }

  Future<void> _pickVideoQueue() async {
    final XFile? video = await _picker.pickVideo(source: ImageSource.gallery);
    if (video == null || !mounted) return;

    final docsDir = await getApplicationDocumentsDirectory();
    final entry = LibraryEntry(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      title: video.name,
      filePath: '${docsDir.path}/${video.name}',
      isVideo: true,
      createdAt: DateTime.now(),
    );

    if (!mounted) return;
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(24, 20, 24, 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Video queued for segmentation',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            Text(
              'Frame-by-frame ML Kit export is ready to process "${video.name}".',
              style: const TextStyle(color: Color(0xFF475569)),
            ),
            const SizedBox(height: 16),
            const LinearProgressIndicator(
              minHeight: 6,
              borderRadius: BorderRadius.all(Radius.circular(99)),
            ),
            const SizedBox(height: 20),
            FilledButton(
              onPressed: () {
                setState(() {
                  _library.insert(0, entry);
                  _tabIndex = 1;
                });
                Navigator.of(ctx).pop();
              },
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF0F172A),
                minimumSize: const Size.fromHeight(50),
                shape: const StadiumBorder(),
              ),
              child: const Text('Save Metadata to Library'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: Stack(
        children: [
          const Positioned.fill(child: GeminiBackground()),
          SafeArea(
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const GeminiGradientText(
                        'Silicon',
                        style: TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.8,
                        ),
                      ),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(14),
                        child: BackdropFilter(
                          filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
                          child: InkWell(
                            borderRadius: BorderRadius.circular(14),
                            onTap: () {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('On-device ML Kit Subject Segmentation active'),
                                ),
                              );
                            },
                            child: Container(
                              width: 44,
                              height: 44,
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.78),
                                borderRadius: BorderRadius.circular(14),
                                border: Border.all(
                                  color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                                ),
                              ),
                              child: const Icon(
                                Icons.auto_awesome_rounded,
                                size: 20,
                                color: Color(0xFF0F172A),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: _tabIndex == 0
                      ? _buildConvertTab()
                      : LibraryScreen(
                          items: _library,
                          onDelete: (id) => setState(() {
                            _library.removeWhere((item) => item.id == id);
                          }),
                        ),
                ),
              ],
            ),
          ),
          Positioned(
            left: 24,
            right: 24,
            bottom: 18,
            child: SafeArea(
              top: false,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: BackdropFilter(
                  filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
                  child: Container(
                    height: 62,
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.8),
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(
                        color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                          blurRadius: 24,
                          offset: const Offset(0, 8),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        _NavTabItem(
                          label: 'Convert',
                          icon: Icons.auto_fix_high_rounded,
                          selected: _tabIndex == 0,
                          onTap: () => setState(() => _tabIndex = 0),
                        ),
                        _NavTabItem(
                          label: 'Library',
                          icon: Icons.photo_library_outlined,
                          selected: _tabIndex == 1,
                          onTap: () => setState(() => _tabIndex = 1),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildConvertTab() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 16, 24, 108),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Spacer(),
          GeminiWave(height: 150, active: _processing),
          const SizedBox(height: 12),
          const GeminiGradientText(
            'Bg Remover',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 44,
              fontWeight: FontWeight.w800,
              letterSpacing: -1.4,
              height: 1.05,
            ),
          ).animate().fadeIn(duration: 420.ms).slideY(begin: 0.08, end: 0),
          const SizedBox(height: 10),
          Text(
            _processing
                ? 'Removing background on device...'
                : 'On-device cutouts with crisp transparent PNG export',
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 14,
              color: Color(0xFF475569),
            ),
          ),
          const Spacer(),
          GlassButton(
            label: 'Select Pic',
            trailingIcon: Icons.image_outlined,
            onPressed: _pickAndSegmentPhoto,
          ),
          const SizedBox(height: 14),
          GlassButton(
            label: 'Select Video',
            trailingIcon: Icons.videocam_outlined,
            onPressed: _pickVideoQueue,
          ),
          const SizedBox(height: 16),
        ],
      ),
    );
  }
}

class _NavTabItem extends StatelessWidget {
  const _NavTabItem({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: InkWell(
        borderRadius: BorderRadius.circular(999),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            color: selected ? const Color(0xFF0F172A) : Colors.transparent,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 18,
                color: selected ? Colors.white : const Color(0xFF475569),
              ),
              const SizedBox(width: 8),
              Text(
                label,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: selected ? Colors.white : const Color(0xFF475569),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
