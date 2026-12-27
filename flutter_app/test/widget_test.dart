import 'package:flutter_test/flutter_test.dart';
import 'package:silicon_bg_remover/main.dart';

void main() {
  testWidgets('SiliconBgRemoverApp renders home hero and actions', (WidgetTester tester) async {
    await tester.pumpWidget(const SiliconBgRemoverApp());
    expect(find.text('Silicon'), findsOneWidget);
    expect(find.text('Bg Remover'), findsOneWidget);
    expect(find.text('Select Pic'), findsOneWidget);
    expect(find.text('Select Video'), findsOneWidget);
  });
}
